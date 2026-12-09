import { Injectable, inject } from "@angular/core";
import { CanActivateFn, Router } from "@angular/router";
import { AuthService } from "./auth.service";
import type { ScopedRole } from "./models";

/**
 * Route guards for the multi-role workspace:
 *  - authGuard: any logged-in user
 *  - roleGuard: route data.roles must intersect the user's scopes
 *    (super_admin passes every staff area).
 */
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.isLoggedIn()) return true;
  return router.createUrlTree(["/login"], { queryParams: { redirect: router.url } });
};

export const roleGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.isLoggedIn()) {
    return router.createUrlTree(["/staff-login"], { queryParams: { redirect: router.url } });
  }
  const roles = (route.data?.["roles"] as (ScopedRole["role"] | "super_admin")[] | undefined) || [];
  if (roles.length === 0) return true;
  const allowed =
    roles.includes("super_admin")
      ? auth.isSuperAdmin()
      : auth.isSuperAdmin() || roles.some((role) => auth.hasRole(role as ScopedRole["role"]));
  if (allowed) return true;
  // Logged in but not for this area: send them to their own home.
  return router.createUrlTree([auth.homeRoute()]);
};
