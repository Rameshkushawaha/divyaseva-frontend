import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from "@angular/core";
import { AdminService } from "../../../../core/admin.service";
import { ToastService } from "../../../../core/toast.service";
import type { SuperOverview } from "../../../../core/models";

/**
 * Super admin landing page — "Platform Overview".
 *
 * Shows the whole-network counters from superOverview() (organizations,
 * temples, live temples, devotees, bookings, donations and the current
 * month revenue), two quick links into the onboarding queue and the audit
 * log, plus a short explainer of the go-live flow. Rendered inside the
 * shared AdminShellComponent (sidebar + outlet already provided).
 */
@Component({
  selector: "app-super-dashboard-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./super-dashboard-page.component.html",
  styleUrl: "./super-dashboard-page.component.scss",
})
export class SuperDashboardPageComponent implements OnInit {
  private admin = inject(AdminService);
  private toast = inject(ToastService);

  readonly overview = signal<SuperOverview | null>(null);
  readonly loading = signal(true);

  /** Stat cards derived from the overview payload. */
  readonly stats = computed(() => {
    const o = this.overview();
    if (!o) return [];
    return [
      { label: "Organizations", value: String(o.orgs) },
      { label: "Temples", value: String(o.temples) },
      { label: "Live temples", value: String(o.liveTemples) },
      { label: "Devotees", value: String(o.devotees) },
      { label: "Bookings", value: String(o.bookings) },
      { label: "Donations", value: String(o.donations) },
      { label: "Revenue this month", value: this.rupees(o.revenueMonth) },
    ];
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.admin.superOverview().subscribe({
      next: (data) => {
        this.overview.set(data);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.toast.notifyApiError(error);
        this.overview.set(null);
        this.loading.set(false);
      },
    });
  }

  /** "₹1,101" — mirrors the shared rupees helper. */
  rupees(amount: number | null | undefined): string {
    return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
  }
}
