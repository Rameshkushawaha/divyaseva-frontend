import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from "@angular/core";
import { forkJoin } from "rxjs";
import { AdminService } from "../../../../core/admin.service";
import { ToastService } from "../../../../core/toast.service";
import type { OrgOverview, PujariOption, StaffBooking, StaffChadhava } from "../../../../core/models";
import { PrettyDatePipe, RupeesPipe } from "../../../../shared/pipes/pipes";

type OrdersTab = "bookings" | "chadhava" | "donations";

/**
 * /org-admin/orders — puja bookings and chadhava requests of the
 * organization (assign pujari, confirm/cancel, advance ritual status).
 * Donations reuse the overview activity feed — the full ledger lives in
 * super-admin payments & audit logs.
 */
@Component({
  selector: "app-org-orders-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./org-orders-page.component.html",
  styleUrl: "./org-orders-page.component.scss",
})
export class OrgOrdersPageComponent implements OnInit {
  private admin = inject(AdminService);
  private toast = inject(ToastService);

  readonly tab = signal<OrdersTab>("bookings");
  readonly bookings = signal<StaffBooking[]>([]);
  readonly chadhava = signal<StaffChadhava[]>([]);
  readonly pujaris = signal<PujariOption[]>([]);
  readonly overview = signal<OrgOverview | null>(null);
  readonly loading = signal(true);
  readonly busy = signal(false);

  /** Per-row pujari pick for the assign selects (booking/request id → userId). */
  readonly assignPick: Record<string, string> = {};

  readonly performanceOptions = ["scheduled", "in_progress", "completed"];

  readonly donations = computed(() =>
    (this.overview()?.recent ?? []).filter((row) => row.kind.toLowerCase().includes("donation")),
  );

  private readonly rupeesPipe = new RupeesPipe();
  private readonly prettyDate = new PrettyDatePipe();

  money(amount: number | null | undefined): string {
    return this.rupeesPipe.transform(amount);
  }

  date(value: string | null | undefined): string {
    return this.prettyDate.transform(value);
  }

  performanceLabel(status: string): string {
    return status.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
  }

  /** Assignable pujaris for the row's temple (falls back to all scoped pujaris). */
  pujarisFor(templeName: string): PujariOption[] {
    const scoped = this.pujaris().filter((p) => p.templeName === templeName);
    return scoped.length ? scoped : this.pujaris();
  }

  ngOnInit(): void {
    this.load();
  }

  setTab(tab: OrdersTab): void {
    this.tab.set(tab);
  }

  load(): void {
    this.loading.set(true);
    forkJoin({
      bookings: this.admin.staffBookings(),
      chadhava: this.admin.staffChadhava(),
      pujaris: this.admin.staffPujaris(),
      overview: this.admin.orgOverview(),
    }).subscribe({
      next: (data) => {
        this.bookings.set(data.bookings.bookings);
        this.chadhava.set(data.chadhava.requests);
        this.pujaris.set(data.pujaris.pujaris);
        this.overview.set(data.overview);
        this.loading.set(false);
      },
      error: (error) => {
        this.toast.notifyApiError(error);
        this.loading.set(false);
      },
    });
  }

  /* ------------------------------ bookings ------------------------------ */

  assignBookingPujari(booking: StaffBooking): void {
    const pujariUserId = this.assignPick[booking.id];
    if (this.busy()) return;
    if (!pujariUserId) {
      this.toast.notifyError("Choose a pujari to assign first.");
      return;
    }
    this.busy.set(true);
    this.admin.assignPujari(booking.id, pujariUserId).subscribe({
      next: () => {
        this.busy.set(false);
        this.toast.notify(`Pujari assigned to booking ${booking.reference_no}.`);
        delete this.assignPick[booking.id];
        this.load();
      },
      error: (error) => {
        this.busy.set(false);
        this.toast.notifyApiError(error);
      },
    });
  }

  setBookingStatus(booking: StaffBooking, status: string): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.admin.updateBookingStatus(booking.id, status).subscribe({
      next: () => {
        this.busy.set(false);
        this.toast.notify(`Booking ${booking.reference_no} ${status}.`);
        this.load();
      },
      error: (error) => {
        this.busy.set(false);
        this.toast.notifyApiError(error);
      },
    });
  }

  advanceBookingPerformance(booking: StaffBooking, performedStatus: string): void {
    if (this.busy() || performedStatus === booking.performed_status) return;
    this.busy.set(true);
    this.admin.updatePerformance(booking.id, performedStatus, "bookings").subscribe({
      next: () => {
        this.busy.set(false);
        this.toast.notify(`Ritual status of ${booking.reference_no} set to ${this.performanceLabel(performedStatus)}.`);
        this.load();
      },
      error: (error) => {
        this.busy.set(false);
        this.toast.notifyApiError(error);
      },
    });
  }

  /* ------------------------------ chadhava ------------------------------ */

  assignChadhavaPujari(request: StaffChadhava): void {
    const pujariUserId = this.assignPick[request.id];
    if (this.busy()) return;
    if (!pujariUserId) {
      this.toast.notifyError("Choose a pujari to assign first.");
      return;
    }
    this.busy.set(true);
    this.admin.assignChadhavaPujari(request.id, pujariUserId).subscribe({
      next: () => {
        this.busy.set(false);
        this.toast.notify(`Pujari assigned to chadhava ${request.reference_no}.`);
        delete this.assignPick[request.id];
        this.load();
      },
      error: (error) => {
        this.busy.set(false);
        this.toast.notifyApiError(error);
      },
    });
  }

  setChadhavaStatus(request: StaffChadhava, status: string): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.admin.updateChadhavaStatus(request.id, status).subscribe({
      next: () => {
        this.busy.set(false);
        this.toast.notify(`Chadhava ${request.reference_no} ${status}.`);
        this.load();
      },
      error: (error) => {
        this.busy.set(false);
        this.toast.notifyApiError(error);
      },
    });
  }

  advanceChadhavaPerformance(request: StaffChadhava, performedStatus: string): void {
    if (this.busy() || performedStatus === request.performed_status) return;
    this.busy.set(true);
    this.admin.updatePerformance(request.id, performedStatus, "chadhava").subscribe({
      next: () => {
        this.busy.set(false);
        this.toast.notify(`Ritual status of ${request.reference_no} set to ${this.performanceLabel(performedStatus)}.`);
        this.load();
      },
      error: (error) => {
        this.busy.set(false);
        this.toast.notifyApiError(error);
      },
    });
  }
}
