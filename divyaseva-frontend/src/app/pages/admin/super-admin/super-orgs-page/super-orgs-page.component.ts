import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from "@angular/core";
import { AdminService } from "../../../../core/admin.service";
import { ToastService } from "../../../../core/toast.service";
import type { Organization } from "../../../../core/models";

const PLAN_CODES = ["starter", "growth", "enterprise"] as const;

/**
 * Super admin "Organizations" page: every tenant on the platform with
 * inline plan + status controls, and a toggle-form to onboard a new
 * organization. Suspend/activate and plan changes go through
 * updateOrganization(); creation goes through createOrganization().
 */
@Component({
  selector: "app-super-orgs-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./super-orgs-page.component.html",
  styleUrl: "./super-orgs-page.component.scss",
})
export class SuperOrgsPageComponent implements OnInit {
  private admin = inject(AdminService);
  private toast = inject(ToastService);

  readonly planCodes = PLAN_CODES;

  readonly orgs = signal<Organization[]>([]);
  readonly loading = signal(true);
  readonly busy = signal(false); // row mutation (status / plan) in flight
  readonly saving = signal(false); // create-organization form in flight
  readonly showCreate = signal(false);

  form = {
    name: "",
    slug: "",
    legalName: "",
    contactPhone: "",
    contactEmail: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
    planCode: "starter",
  };

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.admin.organizations().subscribe({
      next: ({ organizations }) => {
        this.orgs.set(organizations);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.toast.notifyApiError(error);
        this.loading.set(false);
      },
    });
  }

  toggleCreate(): void {
    this.showCreate.update((open) => !open);
  }

  resetForm(): void {
    this.form = {
      name: "",
      slug: "",
      legalName: "",
      contactPhone: "",
      contactEmail: "",
      address: "",
      city: "",
      state: "",
      pincode: "",
      planCode: "starter",
    };
  }

  createOrg(): void {
    if (this.saving()) return;
    const name = this.form.name.trim();
    const slug = this.form.slug.trim().toLowerCase();
    const phone = this.form.contactPhone.trim();
    const email = this.form.contactEmail.trim();
    if (!name || !slug) {
      this.toast.notifyError("Organization name and slug are required.");
      return;
    }
    if (!/^\d{10}$/.test(phone)) {
      this.toast.notifyError("Contact phone must be exactly 10 digits.");
      return;
    }
    if (email && !/^\S+@\S+\.\S+$/.test(email)) {
      this.toast.notifyError("Contact email does not look valid.");
      return;
    }

    // address/pincode are not part of the typed Organization contract but
    // the API stores them on the organization record; they travel as
    // extra fields alongside the required name/slug/planCode.
    const payload = {
      name,
      slug,
      planCode: this.form.planCode,
      legalName: this.form.legalName.trim() || undefined,
      contactPhone: phone,
      contactEmail: email || undefined,
      address: this.form.address.trim() || undefined,
      city: this.form.city.trim() || undefined,
      state: this.form.state.trim() || undefined,
      pincode: this.form.pincode.trim() || undefined,
    };
    this.saving.set(true);
    this.admin
      .createOrganization(payload as Partial<Organization> & { name: string; slug: string; planCode: string })
      .subscribe({
        next: ({ organization }) => {
          this.toast.notify(`Organization "${organization.name}" created.`);
          this.saving.set(false);
          this.resetForm();
          this.showCreate.set(false);
          this.load();
        },
        error: (error: unknown) => {
          this.toast.notifyApiError(error);
          this.saving.set(false);
        },
      });
  }

  /** Suspend / reactivate an organization (suspension asks first). */
  toggleStatus(org: Organization): void {
    if (this.busy()) return;
    const suspending = org.status === "active";
    if (suspending && !confirm(`Suspend "${org.name}"? Their staff loses dashboard access until reactivated.`)) {
      return;
    }
    this.busy.set(true);
    this.admin.updateOrganization(org.id, { status: suspending ? "suspended" : "active" }).subscribe({
      next: () => {
        this.toast.notify(`Organization "${org.name}" ${suspending ? "suspended" : "activated"}.`);
        this.busy.set(false);
        this.load();
      },
      error: (error: unknown) => {
        this.toast.notifyApiError(error);
        this.busy.set(false);
      },
    });
  }

  /** Inline plan change from the row select. */
  changePlan(org: Organization, planCode: string): void {
    if (this.busy() || !planCode || planCode === org.planCode) return;
    this.busy.set(true);
    this.admin.updateOrganization(org.id, { planCode }).subscribe({
      next: () => {
        this.toast.notify(`Plan for "${org.name}" changed to ${planCode}.`);
        this.busy.set(false);
        this.load();
      },
      error: (error: unknown) => {
        this.toast.notifyApiError(error);
        this.busy.set(false);
        this.load(); // restore the server value on the select
      },
    });
  }

  /** "11 Nov 2026" — mirrors the shared prettyDate helper. */
  prettyDate(value: string | null | undefined): string {
    if (!value) return "—";
    const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);
    return Number.isNaN(date.getTime())
      ? value
      : date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  }
}
