import { ChangeDetectionStrategy, Component, computed, inject } from "@angular/core";
import { NavigationEnd, Router, RouterLink, RouterOutlet } from "@angular/router";
import { filter } from "rxjs";
import { AuthService } from "../../../../core/auth.service";
import { ToastRegion } from "../../../../shared/toast-region/toast-region.component";

interface MenuLink {
  path: string;
  label: string;
}

/**
 * Shared shell for all staff areas (workspace / org-admin / super-admin):
 * a sidebar whose menu is derived from the current URL prefix + the
 * user's scopes, and a content outlet. Role guard already ran.
 */
@Component({
  selector: "app-admin-shell",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./admin-shell.component.html",
  styleUrl: "./admin-shell.component.scss",
})
export class AdminShellComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  readonly user = this.auth.user;
  readonly roleLabel = computed(() => {
    if (this.auth.isSuperAdmin()) return "Platform Super Admin";
    if (this.auth.isOrgAdmin()) return "Organization Admin";
    if (this.auth.isManager()) return "Temple Manager";
    if (this.auth.isPujari()) return "Pujari";
    return "Devotee";
  });

  readonly area = computed<"workspace" | "org-admin" | "super-admin">(() => {
    const url = this.router.url;
    if (url.startsWith("/super-admin")) return "super-admin";
    if (url.startsWith("/org-admin")) return "org-admin";
    return "workspace";
  });

  readonly menu = computed<MenuLink[]>(() => {
    switch (this.area()) {
      case "super-admin":
        return [
          { path: "/super-admin", label: "Overview" },
          { path: "/super-admin/organizations", label: "Organizations" },
          { path: "/super-admin/users", label: "Users & Roles" },
          { path: "/super-admin/temples", label: "Temples & KYC" },
          { path: "/super-admin/logs", label: "Audit & Login Logs" },
        ];
      case "org-admin":
        return [
          { path: "/org-admin", label: "Overview" },
          { path: "/org-admin/temples", label: "Temples" },
          { path: "/org-admin/orders", label: "Orders" },
          { path: "/org-admin/catalog", label: "Catalog" },
          { path: "/org-admin/staff", label: "Staff" },
        ];
      default:
        return [{ path: "/workspace", label: "My Workspace" }];
    }
  });

  constructor() {
    // Re-evaluate menu when navigation completes (area switch).
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => {
      this.area();
    });
  }

  logout(event: Event) {
    event.preventDefault();
    this.auth.logout();
    this.router.navigateByUrl("/");
  }
}
