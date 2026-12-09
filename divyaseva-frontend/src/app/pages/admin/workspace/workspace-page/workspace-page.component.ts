import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from "@angular/core";
import type { Observable } from "rxjs";
import { AdminService } from "../../../../core/admin.service";
import { AuthService } from "../../../../core/auth.service";
import { ToastService } from "../../../../core/toast.service";
import type { PujariOption, StaffBooking, StaffChadhava, StaffOverview } from "../../../../core/models";

type WorkspaceTab = "bookings" | "chadhava";
type StatusAction = "confirmed" | "cancelled" | "completed";

/**
 * Allowed ritual-state transitions. The backend re-enforces them; the UI
 * simply offers the next step: unassigned → scheduled → in_progress →
 * performed → completed.
 */
const NEXT_PERFORMED: Record<string, string> = {
  unassigned: "scheduled",
  scheduled: "in_progress",
  in_progress: "performed",
  performed: "completed",
};

/**
 * Staff workspace for temple managers and pujaris: overview stats, the
 * puja-booking / chadhava-request queues, pujari assignment (managers
 * only) and the ritual performance flow. Rendered inside the shared
 * AdminShellComponent, so it carries no header of its own.
 */
@Component({
  selector: "app-workspace-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./workspace-page.component.html",
  styleUrl: "./workspace-page.component.scss",
})
export class WorkspacePageComponent implements OnInit {
  private admin = inject(AdminService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  readonly tab = signal<WorkspaceTab>("bookings");
  readonly statusFilter = signal("all");
  readonly loading = signal(true);
  readonly busy = signal(false);

  readonly stats = signal<StaffOverview["stats"]>({
    assigned: 0,
    scheduled: 0,
    in_progress: 0,
    completed: 0,
  });
  readonly bookings = signal<StaffBooking[]>([]);
  readonly chadhavaRequests = signal<StaffChadhava[]>([]);
  readonly pujaris = signal<PujariOption[]>([]);

  /** Inline "assign pujari" panel: which row is open + the chosen pujari. */
  readonly assigningId = signal<string | null>(null);
  readonly chosenPujari = signal("");

  /** Managers (and org/super admins) may assign pujaris and settle statuses. */
  readonly canManage = computed(
    () => this.auth.isSuperAdmin() || this.auth.isOrgAdmin() || this.auth.isManager(),
  );

  readonly statCards = computed(() => [
    { key: "assigned", label: "Assigned", value: this.stats().assigned },
    { key: "scheduled", label: "Scheduled", value: this.stats().scheduled },
    { key: "in_progress", label: "In Progress", value: this.stats().in_progress },
    { key: "completed", label: "Completed", value: this.stats().completed },
  ]);

  readonly statusOptions = [
    "pending",
    "confirmed",
    "scheduled",
    "in_progress",
    "performed",
    "completed",
  ];

  ngOnInit(): void {
    this.loadOverview();
    this.loadPujaris();
    this.loadList();
  }

  setTab(tab: WorkspaceTab): void {
    if (this.tab() === tab) return;
    this.tab.set(tab);
    this.cancelAssign();
    this.loadList();
  }

  onStatusFilterChange(value: string): void {
    this.statusFilter.set(value);
    this.loadList();
  }

  /** Next allowed ritual state for a row, or null when already completed. */
  nextPerformed(row: StaffBooking | StaffChadhava): string | null {
    return NEXT_PERFORMED[row.performed_status] ?? null;
  }

  /** "in_progress" → "In Progress", for buttons and toasts. */
  performedLabel(value: string): string {
    return value
      .split("_")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");
  }

  /** Assign options for the row's temple (pujaris are scoped per temple). */
  pujarisForTemple(templeName: string): PujariOption[] {
    return this.pujaris().filter((pujari) => pujari.templeName === templeName);
  }

  startAssign(row: StaffBooking | StaffChadhava): void {
    this.assigningId.set(row.id);
    this.chosenPujari.set("");
  }

  cancelAssign(): void {
    this.assigningId.set(null);
    this.chosenPujari.set("");
  }

  /** Managers confirm a pujari for the row whose panel is open. */
  confirmAssign(row: StaffBooking | StaffChadhava): void {
    const pujariUserId = this.chosenPujari();
    if (!pujariUserId) return;
    this.busy.set(true);
    const request$: Observable<unknown> =
      this.tab() === "bookings"
        ? this.admin.assignPujari(row.id, pujariUserId)
        : this.admin.assignChadhavaPujari(row.id, pujariUserId);
    request$.subscribe({
      next: () => {
        this.busy.set(false);
        this.cancelAssign();
        this.toast.notify("Pujari assigned.");
        this.reload();
      },
      error: (error: { error?: string }) => {
        this.busy.set(false);
        this.toast.notifyApiError(error.error ?? error);
      },
    });
  }

  /** All staff advance the ritual state one step (backend re-enforces). */
  advancePerformance(row: StaffBooking | StaffChadhava): void {
    const next = this.nextPerformed(row);
    if (!next) return;
    this.busy.set(true);
    const kind = this.tab() === "bookings" ? "bookings" : "chadhava";
    this.admin.updatePerformance(row.id, next, kind).subscribe({
      next: () => {
        this.busy.set(false);
        this.toast.notify(`Ritual marked as ${this.performedLabel(next)}.`);
        this.reload();
      },
      error: (error: { error?: string }) => {
        this.busy.set(false);
        this.toast.notifyApiError(error.error ?? error);
      },
    });
  }

  /** Manager actions on the request itself: confirm / cancel / complete. */
  setStatus(row: StaffBooking | StaffChadhava, status: StatusAction): void {
    this.busy.set(true);
    const request$: Observable<unknown> =
      this.tab() === "bookings"
        ? this.admin.updateBookingStatus(row.id, status)
        : this.admin.updateChadhavaStatus(row.id, status);
    request$.subscribe({
      next: () => {
        this.busy.set(false);
        this.toast.notify(`Request ${status}.`);
        this.reload();
      },
      error: (error: { error?: string }) => {
        this.busy.set(false);
        this.toast.notifyApiError(error.error ?? error);
      },
    });
  }

  /* ------------------------------ loading ------------------------------ */

  private reload(): void {
    this.loadOverview();
    this.loadList();
  }

  private loadOverview(): void {
    this.admin.staffOverview().subscribe({
      next: (data) => this.stats.set(data.stats),
      error: (error) => this.toast.notifyApiError(error.error ?? error),
    });
  }

  private loadPujaris(): void {
    this.admin.staffPujaris().subscribe({
      next: (data) => this.pujaris.set(data.pujaris ?? []),
      error: (error) => this.toast.notifyApiError(error.error ?? error),
    });
  }

  private loadList(): void {
    this.loading.set(true);
    const status = this.statusFilter();
    const filtered = status === "all" ? undefined : status;
    if (this.tab() === "bookings") {
      this.admin.staffBookings(filtered).subscribe({
        next: (data) => {
          this.bookings.set(data.bookings ?? []);
          this.loading.set(false);
        },
        error: (error: { error?: string }) => {
          this.loading.set(false);
          this.toast.notifyApiError(error.error ?? error);
        },
      });
    } else {
      this.admin.staffChadhava(filtered).subscribe({
        next: (data) => {
          this.chadhavaRequests.set(data.requests ?? []);
          this.loading.set(false);
        },
        error: (error: { error?: string }) => {
          this.loading.set(false);
          this.toast.notifyApiError(error.error ?? error);
        },
      });
    }
  }
}
