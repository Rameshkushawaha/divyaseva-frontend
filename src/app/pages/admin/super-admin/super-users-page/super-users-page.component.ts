import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from "@angular/core";
import { AdminService } from "../../../../core/admin.service";
import { ToastService } from "../../../../core/toast.service";
import type { AdminTemple, AdminUser, Organization, ScopedRole } from "../../../../core/models";

/**
 * Super admin "Users & Roles" page: search/filter every account on the
 * platform, create super admins or devotees, and manage per-user scoped
 * roles (org_admin / temple_manager / pujari) with grant + revoke against
 * grantRole()/revokeRole(). Account enablement goes through setUserActive().
 */
@Component({
  selector: "app-super-users-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./super-users-page.component.html",
  styleUrl: "./super-users-page.component.scss",
})
export class SuperUsersPageComponent implements OnInit {
  private admin = inject(AdminService);
  private toast = inject(ToastService);

  readonly users = signal<AdminUser[]>([]);
  readonly orgs = signal<Organization[]>([]);
  readonly temples = signal<AdminTemple[]>([]);
  readonly loading = signal(true);
  readonly busy = signal(false); // activate/deactivate in flight
  readonly saving = signal(false); // create-user form in flight
  readonly showCreate = signal(false);

  // Filters (loaded via applyFilters -> superUsers(q, role)).
  q = "";
  role = "all";

  createForm = {
    fullName: "",
    phone: "",
    email: "",
    role: "devotee",
    password: "",
  };

  // Grant panel: one open panel at a time, keyed by user id.
  readonly grantFor = signal<string | null>(null);
  readonly grantBusy = signal(false);
  grantRoleField = "org_admin";
  grantOrgId = "";
  grantTempleId = "";

  /** Temples of the currently selected organization, for the grant panel. */
  grantTempleOptions(): AdminTemple[] {
    return this.temples().filter((temple) => temple.orgId === this.grantOrgId);
  }

  ngOnInit(): void {
    this.loadUsers();
    this.loadLookups();
  }

  loadUsers(): void {
    this.loading.set(true);
    this.admin.superUsers(this.q.trim() || undefined, this.role).subscribe({
      next: ({ users }) => {
        this.users.set(users);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.toast.notifyApiError(error);
        this.loading.set(false);
      },
    });
  }

  /** Orgs + temples feed the grant panel selects. */
  private loadLookups(): void {
    this.admin.organizations().subscribe({
      next: ({ organizations }) => this.orgs.set(organizations),
      error: (error: unknown) => this.toast.notifyApiError(error),
    });
    this.admin.superTemples().subscribe({
      next: ({ temples }) => this.temples.set(temples),
      error: (error: unknown) => this.toast.notifyApiError(error),
    });
  }

  applyFilters(): void {
    this.loadUsers();
  }

  resetFilters(): void {
    this.q = "";
    this.role = "all";
    this.loadUsers();
  }

  toggleCreate(): void {
    this.showCreate.update((open) => !open);
  }

  createUser(): void {
    if (this.saving()) return;
    const fullName = this.createForm.fullName.trim();
    const phone = this.createForm.phone.trim();
    const email = this.createForm.email.trim();
    const password = this.createForm.password;
    if (!fullName) {
      this.toast.notifyError("Full name is required.");
      return;
    }
    if (!/^\d{10}$/.test(phone)) {
      this.toast.notifyError("Phone must be exactly 10 digits.");
      return;
    }
    if (email && !/^\S+@\S+\.\S+$/.test(email)) {
      this.toast.notifyError("Email does not look valid.");
      return;
    }
    if (password && password.length < 8) {
      this.toast.notifyError("Password must be at least 8 characters — or leave it empty.");
      return;
    }

    this.saving.set(true);
    this.admin
      .createUser({
        fullName,
        phone,
        email: email || undefined,
        role: this.createForm.role as "super_admin" | "devotee",
        password: password || undefined,
      })
      .subscribe({
        next: ({ user }) => {
          this.toast.notify(`User "${user.fullName}" created as ${user.role}.`);
          this.saving.set(false);
          this.createForm = { fullName: "", phone: "", email: "", role: "devotee", password: "" };
          this.showCreate.set(false);
          this.loadUsers();
        },
        error: (error: unknown) => {
          this.toast.notifyApiError(error);
          this.saving.set(false);
        },
      });
  }

  /** Deactivate asks for confirmation; reactivation is direct. */
  toggleActive(user: AdminUser): void {
    if (this.busy()) return;
    const deactivating = user.isActive;
    if (deactivating && !confirm(`Deactivate ${user.fullName}? They lose access until reactivated.`)) {
      return;
    }
    this.busy.set(true);
    this.admin.setUserActive(user.id, !deactivating).subscribe({
      next: () => {
        this.toast.notify(`${user.fullName} ${deactivating ? "deactivated" : "activated"}.`);
        this.busy.set(false);
        this.loadUsers();
      },
      error: (error: unknown) => {
        this.toast.notifyApiError(error);
        this.busy.set(false);
      },
    });
  }

  openGrant(user: AdminUser): void {
    if (this.grantFor() === user.id) {
      this.grantFor.set(null);
      return;
    }
    this.grantFor.set(user.id);
    this.grantRoleField = "org_admin";
    this.grantOrgId = "";
    this.grantTempleId = "";
  }

  onGrantRoleChange(role: string): void {
    this.grantRoleField = role;
    if (role === "org_admin") this.grantTempleId = "";
  }

  onGrantOrgChange(orgId: string): void {
    this.grantOrgId = orgId;
    this.grantTempleId = "";
  }

  submitGrant(user: AdminUser): void {
    if (this.grantBusy()) return;
    if (!this.grantOrgId) {
      this.toast.notifyError("Choose an organization to scope the role to.");
      return;
    }
    const needsTemple = this.grantRoleField !== "org_admin";
    if (needsTemple && !this.grantTempleId) {
      this.toast.notifyError("temple_manager and pujari roles must be scoped to one temple.");
      return;
    }
    this.grantBusy.set(true);
    this.admin
      .grantRole(user.id, this.grantRoleField, this.grantOrgId, needsTemple ? this.grantTempleId : undefined)
      .subscribe({
        next: () => {
          this.toast.notify(`Granted ${this.grantRoleField} to ${user.fullName}.`);
          this.grantBusy.set(false);
          this.loadUsers(); // fresh scopes; the panel stays open on this user
        },
        error: (error: unknown) => {
          this.toast.notifyApiError(error);
          this.grantBusy.set(false);
        },
      });
  }

  /**
   * The users list carries only {role, orgId, templeId} per scope, while
   * revokeRole() expects a roleId. The backend treats the composite
   * "role:orgId:templeId" string as the scope key; if it rejects that
   * composite, the error handler below surfaces the API message. The
   * backend contract is authoritative — never guess another format here.
   */
  revokeScope(user: AdminUser, scope: ScopedRole): void {
    if (this.grantBusy()) return;
    if (!confirm(`Revoke ${scope.role} from ${user.fullName}?`)) return;
    const composite = `${scope.role}:${scope.orgId}:${scope.templeId || ""}`;
    this.grantBusy.set(true);
    this.admin.revokeRole(user.id, composite).subscribe({
      next: () => {
        this.toast.notify(`Revoked ${scope.role} from ${user.fullName}.`);
        this.grantBusy.set(false);
        this.loadUsers();
      },
      error: (error: unknown) => {
        this.toast.notifyApiError(error);
        this.grantBusy.set(false);
      },
    });
  }

  /** "org_admin@Acme Trust, pujari@Kashi Vishwanath" style summary. */
  scopeSummary(user: AdminUser): string {
    if (!user.scopes.length) return "—";
    return user.scopes
      .map(
        (scope) =>
          `${scope.role}@${scope.templeName || scope.orgName || this.truncate(scope.templeId || scope.orgId)}`,
      )
      .join(", ");
  }

  /** UUIDs are truncated to 8 chars + "…" for table display. */
  truncate(id: string | null | undefined): string {
    if (!id) return "—";
    return id.length > 8 ? `${id.slice(0, 8)}…` : id;
  }
}
