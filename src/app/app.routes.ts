import { Routes } from "@angular/router";
import { authGuard, roleGuard } from "./core/auth.guard";
import { NotFoundPageComponent } from "./pages/not-found/not-found-page/not-found-page.component";

/**
 * v2 route table. Public pages keep the exact URLs of the static site:
 * each public feature NgModule registers its own flat routes via
 * RouterModule.forChild (Angular 22 merges eager forChild arrays into
 * the ROUTES token BEFORE this forRoot array).
 *
 * ORDERING RULE: the '**' wildcard MUST be the last entry of THIS array.
 * Registering it via a forChild module would shadow the lazily-loaded
 * staff areas below (a forChild '**' is matched before the forRoot
 * lazy routes and every unknown URL would render the 404 page).
 */
export const routes: Routes = [
  // Manager / pujari workspace (their temple's orders).
  {
    path: "workspace",
    canActivate: [authGuard, roleGuard],
    data: { roles: ["temple_manager", "pujari", "org_admin"] },
    loadChildren: () =>
      import("./pages/admin/workspace/workspace.module").then((m) => m.WorkspaceModule),
  },
  // Organization admin dashboard (one client, possibly many temples).
  {
    path: "org-admin",
    canActivate: [authGuard, roleGuard],
    data: { roles: ["org_admin"] },
    loadChildren: () =>
      import("./pages/admin/org-admin/org-admin.module").then((m) => m.OrgAdminModule),
  },
  // Platform super admin (any tenant, KYC review, go-live, audit logs).
  {
    path: "super-admin",
    canActivate: [authGuard, roleGuard],
    data: { roles: ["super_admin"] },
    loadChildren: () =>
      import("./pages/admin/super-admin/super-admin.module").then((m) => m.SuperAdminModule),
  },
  // Wildcard — must stay LAST. Component is declared by NotFoundModule
  // (still imported eagerly in AppModule) so it resolves in the root injector.
  {
    path: "**",
    component: NotFoundPageComponent,
    title: "Page not found | DivyaSeva",
  },
];
