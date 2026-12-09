import { Injectable, inject } from "@angular/core";
import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest,
} from "@angular/common/http";
import { Observable, catchError, switchMap, throwError } from "rxjs";
import { AuthService } from "./auth.service";

/**
 * Adds the Bearer token to /api calls. On a 401 for a staff session with
 * a refresh token it tries ONE silent refresh + retry; otherwise the
 * session is cleared so guards send the user back to login.
 */
@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  private auth = inject(AuthService);
  private refreshing = false;

  intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    const token = this.auth.token();
    const isAuthCall = req.url.includes("/api/auth/");
    const withToken = token && !isAuthCall ? this.withBearer(req, token) : req;

    return next.handle(withToken).pipe(
      catchError((error: unknown) => {
        const status = error instanceof HttpErrorResponse ? error.status : 0;
        if (status !== 401 || isAuthCall || this.refreshing || !this.auth.refreshToken()) {
          return throwError(() => error);
        }
        // One silent refresh + retry for staff sessions.
        this.refreshing = true;
        return this.auth.refreshSession().pipe(
          switchMap((user) => {
            this.refreshing = false;
            const fresh = this.auth.token();
            return next.handle(fresh ? this.withBearer(req, fresh) : req);
          }),
          catchError((refreshError) => {
            this.refreshing = false;
            return throwError(() => refreshError);
          }),
        );
      }),
    );
  }

  private withBearer(req: HttpRequest<unknown>, token: string): HttpRequest<unknown> {
    return req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  }
}
