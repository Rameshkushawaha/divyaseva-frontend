import { Injectable, computed, inject, signal } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { Observable, catchError, map, throwError } from "rxjs";
import { environment } from "../../environments/environment";
import type { ScopedRole, SessionUser } from "./models";

const TOKEN_KEY = "divyaseva_token_v2";
const REFRESH_KEY = "divyaseva_refresh_v2";
const USER_KEY = "divyaseva_user_v2";

/**
 * v2 auth — every role logs in here:
 *  - devotees: OTP (request-otp / verify-otp); first OTP self-registers
 *  - staff (super admin, org admin, temple manager, pujari):
 *    password via /auth/staff/login (+ refresh-token rotation)
 * Role scopes arrive from the API (user.scopes) and drive guards/menus.
 */
@Injectable({ providedIn: "root" })
export class AuthService {
  private http = inject(HttpClient);

  /** Reactive session state: user profile + JWT token. */
  readonly user = signal<SessionUser | null>(this.restoreUser());
  readonly isLoggedIn = computed(() => this.user() !== null);
  readonly scopes = computed<ScopedRole[]>(() => this.user()?.scopes ?? []);
  readonly isSuperAdmin = computed(() => this.user()?.role === "super_admin");
  readonly isOrgAdmin = computed(() => this.scopes().some((s) => s.role === "org_admin"));
  readonly isManager = computed(() => this.scopes().some((s) => s.role === "temple_manager"));
  readonly isPujari = computed(() => this.scopes().some((s) => s.role === "pujari"));
  readonly isStaff = computed(() => this.isSuperAdmin() || this.scopes().length > 0);
  /** Where to send this user after login (guards + login pages use it). */
  readonly homeRoute = computed(() => {
    if (this.isSuperAdmin()) return "/super-admin";
    if (this.isOrgAdmin()) return "/org-admin";
    if (this.isManager() || this.isPujari()) return "/workspace";
    return "/profile";
  });

  /* ----------------------------- 1) devotee OTP --------------------------- */

  /** POST /api/auth/request-otp — in demo mode returns the OTP. */
  requestOtp(phone: string, name?: string): Observable<{ message: string; demoOtp?: string; expiresInSeconds: number }> {
    return this.http
      .post<{ message: string; demoOtp?: string; expiresInSeconds: number }>(
        `${environment.apiUrl}/auth/request-otp`,
        { phone, name },
      )
      .pipe(
        catchError((error) =>
          throwError(() => error?.error?.error || "Could not send OTP. Please try again."),
        ),
      );
  }

  /** POST /api/auth/verify-otp — logs in or creates the account. */
  verifyOtp(phone: string, code: string, name?: string): Observable<SessionUser> {
    return this.http
      .post<{ token: string; user: SessionUser }>(`${environment.apiUrl}/auth/verify-otp`, { phone, code, name })
      .pipe(
        map((response) => {
          this.storeSession(response.token, null, response.user);
          return response.user;
        }),
        catchError((error) =>
          throwError(() => error?.error?.error || "Verification failed. Please try again."),
        ),
      );
  }

  /* ------------------------------ 2) staff login -------------------------- */

  /** POST /api/auth/staff/login — super admin / org admin / manager / pujari. */
  staffLogin(phone: string, password: string): Observable<SessionUser> {
    return this.http
      .post<{ token: string; refreshToken: string; user: SessionUser }>(
        `${environment.apiUrl}/auth/staff/login`,
        { phone, password },
      )
      .pipe(
        map((response) => {
          this.storeSession(response.token, response.refreshToken, response.user);
          return response.user;
        }),
        catchError((error) =>
          throwError(() => error?.error?.error || "Invalid mobile number or password."),
        ),
      );
  }

  /* ------------------------------ 3) session ------------------------------ */

  /** POST /api/auth/refresh — exchange the refresh token for a new pair. */
  refreshSession(): Observable<SessionUser> {
    const refreshToken = this.refreshToken();
    if (!refreshToken) {
      return throwError(() => ({ error: "No session to refresh." }));
    }
    return this.http
      .post<{ token: string; refreshToken: string; user: SessionUser }>(`${environment.apiUrl}/auth/refresh`, {
        refreshToken,
      })
      .pipe(
        map((response) => {
          this.storeSession(response.token, response.refreshToken, response.user);
          return response.user;
        }),
        catchError((error) => {
          this.logout(true);
          return throwError(() => error?.error?.error || "Session expired. Please log in again.");
        }),
      );
  }

  /** PUT /api/auth/me — profile-details form on the profile page. */
  updateProfile(details: {
    fullName: string;
    phone: string;
    email?: string;
    gender?: string;
    birthDate?: string;
    birthplace?: string;
  }): Observable<SessionUser> {
    return this.http
      .put<{ token: string; user: SessionUser }>(`${environment.apiUrl}/auth/me`, details, {
        headers: this.authHeaders(),
      })
      .pipe(
        map((response) => {
          this.storeSession(response.token, null, response.user);
          return response.user;
        }),
        catchError((error) =>
          throwError(() => error?.error?.error || "Could not save profile details."),
        ),
      );
  }

  token(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  }

  refreshToken(): string | null {
    try {
      return localStorage.getItem(REFRESH_KEY);
    } catch {
      return null;
    }
  }

  private authHeaders(): Record<string, string> {
    const token = this.token();
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  /** Generic authed request helper for other services. */
  get headers(): Record<string, string> {
    return this.authHeaders();
  }

  /** Role checks used by guards, menus and dashboards. */
  hasRole(role: ScopedRole["role"]): boolean {
    return this.scopes().some((s) => s.role === role);
  }

  /** Org ids for a role (org_admin → their orgs; staff roles carry orgId too). */
  orgIdsOf(role?: ScopedRole["role"]): string[] {
    const list = role ? this.scopes().filter((s) => s.role === role) : this.scopes();
    return Array.from(new Set(list.map((s) => s.orgId)));
  }

  /** Temple ids for a role (manager/pujari scoped temples). */
  templeIdsOf(role: ScopedRole["role"]): string[] {
    return this.scopes()
      .filter((s) => s.role === role && s.templeId)
      .map((s) => s.templeId as string);
  }

  logout(silent = false) {
    const refreshToken = this.refreshToken();
    if (refreshToken) {
      // Fire-and-forget: revoke server-side; local cleanup happens anyway.
      this.http.post(`${environment.apiUrl}/auth/logout`, { refreshToken }).subscribe({ error: () => undefined });
    }
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(REFRESH_KEY);
      localStorage.removeItem(USER_KEY);
    } catch {
      // storage may be unavailable
    }
    if (!silent) this.user.set(null);
  }

  private restoreUser(): SessionUser | null {
    try {
      const raw = localStorage.getItem(USER_KEY);
      const token = this.token();
      if (raw && token) return JSON.parse(raw) as SessionUser;
      if (raw && !token) localStorage.removeItem(USER_KEY);
      return null;
    } catch {
      return null;
    }
  }

  private storeSession(token: string, refreshToken: string | null, user: SessionUser) {
    try {
      localStorage.setItem(TOKEN_KEY, token);
      if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch {
      // storage may be unavailable
    }
    this.user.set(user);
  }
}
