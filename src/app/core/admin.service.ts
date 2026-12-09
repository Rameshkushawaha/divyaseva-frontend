import { Injectable, inject } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { Observable, catchError, throwError } from "rxjs";
import { environment } from "../../environments/environment";
import { AuthService } from "./auth.service";
import type {
  AdminCampaign,
  AdminCause,
  AdminPuja,
  AdminTemple,
  AdminUser,
  AuditLogRow,
  LoginLogRow,
  Organization,
  OrgOverview,
  OrgTempleDetail,
  PaymentAccount,
  PaymentRecord,
  PujariOption,
  StaffBooking,
  StaffChadhava,
  StaffMember,
  StaffOverview,
  SuperOverview,
} from "./models";

/**
 * Staff/tenant APIs (org admin, temple manager, pujari, super admin).
 * All endpoints are tenant-scoped server-side; the client just presents
 * them. Auth headers come from the shared AuthService token.
 */
@Injectable({ providedIn: "root" })
export class AdminService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);

  private get<T>(path: string, params?: Record<string, string>): Observable<T> {
    return this.http
      .get<T>(`${environment.apiUrl}${path}`, { params: params as never, headers: this.auth.headers })
      .pipe(catchError(this.toApiError));
  }

  private post<T>(path: string, body: unknown): Observable<T> {
    return this.http
      .post<T>(`${environment.apiUrl}${path}`, body, { headers: this.auth.headers })
      .pipe(catchError(this.toApiError));
  }

  private patch<T>(path: string, body: unknown): Observable<T> {
    return this.http
      .request<T>("PATCH", `${environment.apiUrl}${path}`, { body, headers: this.auth.headers })
      .pipe(catchError(this.toApiError));
  }

  private delete<T>(path: string): Observable<T> {
    return this.http
      .delete<T>(`${environment.apiUrl}${path}`, { headers: this.auth.headers })
      .pipe(catchError(this.toApiError));
  }

  private toApiError = (error: { error?: { error?: string }; status?: number }) =>
    throwError(() => ({
      error: error?.error?.error || "Something went wrong. Please try again.",
      status: error?.status || 0,
    }));

  /* ------------------------- staff workspace ------------------------- */

  staffOverview(): Observable<StaffOverview> {
    return this.get("/staff/overview");
  }

  staffBookings(status?: string): Observable<{ bookings: StaffBooking[] }> {
    return this.get("/staff/bookings", status ? { status } : undefined);
  }

  staffBooking(id: string): Observable<{ booking: StaffBooking; pujaris?: PujariOption[] }> {
    return this.get(`/staff/bookings/${id}`);
  }

  assignPujari(id: string, pujariUserId: string): Observable<{ booking: StaffBooking }> {
    return this.patch(`/staff/bookings/${id}/assign`, { pujariUserId });
  }

  updatePerformance(
    id: string,
    performedStatus: string,
    kind: "bookings" | "chadhava" = "bookings",
  ): Observable<{ booking: StaffBooking; request?: StaffChadhava }> {
    return this.patch(`/staff/${kind}/${id}/performance`, { performedStatus });
  }

  updateBookingStatus(id: string, status: string): Observable<{ booking: StaffBooking }> {
    return this.patch(`/staff/bookings/${id}/status`, { status });
  }

  staffChadhava(status?: string): Observable<{ requests: StaffChadhava[] }> {
    return this.get("/staff/chadhava", status ? { status } : undefined);
  }

  /** Assignable pujaris for the caller's scoped temples. */
  staffPujaris(): Observable<{ pujaris: PujariOption[] }> {
    return this.get("/staff/pujaris");
  }

  assignChadhavaPujari(id: string, pujariUserId: string): Observable<{ request: StaffChadhava }> {
    return this.patch(`/staff/chadhava/${id}/assign`, { pujariUserId });
  }

  updateChadhavaStatus(id: string, status: string): Observable<{ request: StaffChadhava }> {
    return this.patch(`/staff/chadhava/${id}/status`, { status });
  }

  /* --------------------------- org admin ----------------------------- */

  orgOverview(): Observable<OrgOverview> {
    return this.get("/org/overview");
  }

  orgTemples(): Observable<{ temples: AdminTemple[] }> {
    return this.get("/org/temples");
  }

  orgTemple(id: string): Observable<OrgTempleDetail> {
    return this.get(`/org/temples/${id}`);
  }

  createTemple(input: Partial<AdminTemple> & { name: string; slug: string; city: string; state: string; region: string; deity: string; description: string }): Observable<{ temple: AdminTemple }> {
    return this.post("/org/temples", input);
  }

  updateTemple(id: string, patch: Partial<AdminTemple>): Observable<{ temple: AdminTemple }> {
    return this.patch(`/org/temples/${id}`, patch);
  }

  submitKyc(
    templeId: string,
    documents: { docType: string; docNumber?: string; fileUrl: string }[],
  ): Observable<{ temple: AdminTemple }> {
    return this.post(`/org/temples/${templeId}/kyc`, { documents });
  }

  orgStaff(): Observable<{ staff: StaffMember[] }> {
    return this.get("/org/staff");
  }

  inviteStaff(input: {
    fullName: string;
    phone: string;
    email?: string;
    role: "temple_manager" | "pujari";
    templeId: string;
    password: string;
    designation?: string;
    specialization?: string;
    experienceYears?: number;
  }): Observable<{ staff: StaffMember }> {
    return this.post("/org/staff", input);
  }

  setStaffActive(userId: string, isActive: boolean): Observable<{ staff: StaffMember }> {
    return this.patch(`/org/staff/${userId}`, { isActive });
  }

  orgPujas(): Observable<{ pujas: AdminPuja[] }> {
    return this.get("/org/pujas");
  }

  createPuja(input: Partial<AdminPuja> & { templeId: string; name: string; slug: string; price: number }): Observable<{ puja: AdminPuja }> {
    return this.post("/org/pujas", input);
  }

  updatePuja(id: string, patch: Partial<AdminPuja>): Observable<{ puja: AdminPuja }> {
    return this.patch(`/org/pujas/${id}`, patch);
  }

  deletePuja(id: string): Observable<{ message: string }> {
    return this.delete(`/org/pujas/${id}`);
  }

  orgCampaigns(): Observable<{ campaigns: AdminCampaign[] }> {
    return this.get("/org/campaigns");
  }

  createCampaign(input: Partial<AdminCampaign> & { templeId: string; name: string; slug: string; label: string; amount: number }): Observable<{ campaign: AdminCampaign }> {
    return this.post("/org/campaigns", input);
  }

  updateCampaign(id: string, patch: Partial<AdminCampaign>): Observable<{ campaign: AdminCampaign }> {
    return this.patch(`/org/campaigns/${id}`, patch);
  }

  deleteCampaign(id: string): Observable<{ message: string }> {
    return this.delete(`/org/campaigns/${id}`);
  }

  orgCauses(): Observable<{ causes: AdminCause[] }> {
    return this.get("/org/causes");
  }

  createCause(input: Partial<AdminCause> & { templeId: string; name: string; slug: string; intention: string; suggestedAmount: number }): Observable<{ cause: AdminCause }> {
    return this.post("/org/causes", input);
  }

  updateCause(id: string, patch: Partial<AdminCause>): Observable<{ cause: AdminCause }> {
    return this.patch(`/org/causes/${id}`, patch);
  }

  deleteCause(id: string): Observable<{ message: string }> {
    return this.delete(`/org/causes/${id}`);
  }

  paymentAccounts(templeId?: string): Observable<{ accounts: PaymentAccount[] }> {
    return this.get("/org/payment-accounts", templeId ? { templeId } : undefined);
  }

  createPaymentAccount(input: Partial<PaymentAccount> & { templeId: string; method: string }): Observable<{ account: PaymentAccount }> {
    return this.post("/org/payment-accounts", input);
  }

  /* --------------------------- super admin --------------------------- */

  superOverview(): Observable<SuperOverview> {
    return this.get("/superadmin/overview");
  }

  organizations(): Observable<{ organizations: Organization[] }> {
    return this.get("/superadmin/organizations");
  }

  createOrganization(input: Partial<Organization> & { name: string; slug: string; planCode: string }): Observable<{ organization: Organization }> {
    return this.post("/superadmin/organizations", input);
  }

  updateOrganization(id: string, patch: { status?: string; planCode?: string }): Observable<{ organization: Organization }> {
    return this.patch(`/superadmin/organizations/${id}`, patch);
  }

  superUsers(q?: string, role?: string): Observable<{ users: AdminUser[] }> {
    const params: Record<string, string> = {};
    if (q) params["q"] = q;
    if (role && role !== "all") params["role"] = role;
    return this.get("/superadmin/users", Object.keys(params).length ? params : undefined);
  }

  createUser(input: { fullName: string; phone: string; email?: string; role: "super_admin" | "devotee"; password?: string }): Observable<{ user: AdminUser }> {
    return this.post("/superadmin/users", input);
  }

  setUserActive(id: string, isActive: boolean): Observable<{ user: AdminUser }> {
    return this.patch(`/superadmin/users/${id}`, { isActive });
  }

  grantRole(userId: string, role: string, orgId: string, templeId?: string): Observable<{ scopes: unknown }> {
    return this.patch(`/superadmin/users/${userId}/roles`, { grant: { role, orgId, templeId } });
  }

  revokeRole(userId: string, roleId: string): Observable<{ scopes: unknown }> {
    return this.patch(`/superadmin/users/${userId}/roles`, { revoke: roleId });
  }

  superTemples(status?: string): Observable<{ temples: AdminTemple[] }> {
    return this.get("/superadmin/temples", status && status !== "all" ? { status } : undefined);
  }

  superTemple(id: string): Observable<OrgTempleDetail> {
    return this.get(`/superadmin/temples/${id}`);
  }

  reviewKyc(documentId: string, approve: boolean, remarks?: string): Observable<{ document: KycDocRow }> {
    return this.patch(`/superadmin/kyc/${documentId}`, { approve, remarks });
  }

  verifyPaymentAccount(accountId: string, approve: boolean): Observable<{ account: PaymentAccount }> {
    return this.patch(`/superadmin/payment-accounts/${accountId}/verify`, { approve });
  }

  goLive(templeId: string): Observable<{ temple: AdminTemple }> {
    return this.patch(`/superadmin/temples/${templeId}/go-live`, {});
  }

  setTempleStatus(templeId: string, status: string): Observable<{ temple: AdminTemple }> {
    return this.patch(`/superadmin/temples/${templeId}/status`, { status });
  }

  auditLogs(filters: { orgId?: string; action?: string; limit?: number } = {}): Observable<{ logs: AuditLogRow[] }> {
    const params: Record<string, string> = {};
    if (filters.orgId) params["orgId"] = filters.orgId;
    if (filters.action) params["action"] = filters.action;
    if (filters.limit) params["limit"] = String(filters.limit);
    return this.get("/superadmin/audit-logs", Object.keys(params).length ? params : undefined);
  }

  loginLogs(filters: { phone?: string; limit?: number } = {}): Observable<{ logs: LoginLogRow[] }> {
    const params: Record<string, string> = {};
    if (filters.phone) params["phone"] = filters.phone;
    if (filters.limit) params["limit"] = String(filters.limit);
    return this.get("/superadmin/login-logs", Object.keys(params).length ? params : undefined);
  }

  payments(): Observable<{ payments: PaymentRecord[] }> {
    return this.get("/payments/mine");
  }
}

interface KycDocRow {
  id: string;
  status: string;
}
