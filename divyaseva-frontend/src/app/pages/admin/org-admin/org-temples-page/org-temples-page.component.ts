import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from "@angular/core";
import { AdminService } from "../../../../core/admin.service";
import { ToastService } from "../../../../core/toast.service";
import type { AdminTemple } from "../../../../core/models";

/**
 * /org-admin/temples — "Our Temples": every temple of the organization
 * with its onboarding state, plus the add-temple form that starts the
 * draft → profile → KYC → payment → ready → live flow.
 */
@Component({
  selector: "app-org-temples-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./org-temples-page.component.html",
  styleUrl: "./org-temples-page.component.scss",
})
export class OrgTemplesPageComponent implements OnInit {
  private admin = inject(AdminService);
  private toast = inject(ToastService);

  readonly temples = signal<AdminTemple[]>([]);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly showForm = signal(false);
  readonly slugTouched = signal(false);

  readonly steps = ["draft", "profile", "kyc_pending", "kyc_approved", "payment_pending", "ready", "live"];
  readonly regions = ["North", "West", "South", "East"];

  form = {
    name: "",
    slug: "",
    city: "",
    state: "",
    region: "North",
    deity: "",
    image: "/assets/temple-shiv.svg",
    description: "",
    detail: "",
  };

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.admin.orgTemples().subscribe({
      next: ({ temples }) => {
        this.temples.set(temples);
        this.loading.set(false);
      },
      error: (error) => {
        this.toast.notifyApiError(error);
        this.loading.set(false);
      },
    });
  }

  toggleForm(): void {
    this.showForm.update((open) => !open);
    if (this.showForm()) this.resetForm();
  }

  /** Auto-suggest the slug from the name until the user edits it manually. */
  onNameInput(): void {
    if (!this.slugTouched()) {
      this.form.slug = this.slugify(this.form.name);
    }
  }

  create(): void {
    if (this.busy()) return;
    const f = this.form;
    if (
      !f.name.trim() ||
      !f.slug.trim() ||
      !f.city.trim() ||
      !f.state.trim() ||
      !f.deity.trim() ||
      !f.description.trim()
    ) {
      this.toast.notifyError("Name, slug, city, state, deity and description are required.");
      return;
    }
    this.busy.set(true);
    this.admin
      .createTemple({
        name: f.name.trim(),
        slug: this.slugify(f.slug),
        city: f.city.trim(),
        state: f.state.trim(),
        region: f.region,
        deity: f.deity.trim(),
        image: f.image.trim() || "/assets/temple-shiv.svg",
        description: f.description.trim(),
        detail: f.detail.trim(),
      })
      .subscribe({
        next: ({ temple }) => {
          this.busy.set(false);
          this.toast.notify(
            `Temple "${temple.name}" created. Complete the profile, submit KYC and add a payment account to go live.`,
          );
          this.showForm.set(false);
          this.resetForm();
          this.load();
        },
        error: (error) => {
          this.busy.set(false);
          this.toast.notifyApiError(error);
        },
      });
  }

  private resetForm(): void {
    this.form = {
      name: "",
      slug: "",
      city: "",
      state: "",
      region: "North",
      deity: "",
      image: "/assets/temple-shiv.svg",
      description: "",
      detail: "",
    };
    this.slugTouched.set(false);
  }

  private slugify(value: string): string {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }
}
