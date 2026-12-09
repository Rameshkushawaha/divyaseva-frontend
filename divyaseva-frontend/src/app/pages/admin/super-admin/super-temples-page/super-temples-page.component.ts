import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from "@angular/core";
import { AdminService } from "../../../../core/admin.service";
import { ToastService } from "../../../../core/toast.service";
import type { AdminTemple } from "../../../../core/models";

/**
 * Super admin "Temples & KYC" page: the whole platform onboarding queue.
 * Filter by lifecycle status, open a temple's full review screen, and use
 * the quick actions to flip ready temples live or suspend live ones.
 */
@Component({
  selector: "app-super-temples-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./super-temples-page.component.html",
  styleUrl: "./super-temples-page.component.scss",
})
export class SuperTemplesPageComponent implements OnInit {
  private admin = inject(AdminService);
  private toast = inject(ToastService);

  readonly temples = signal<AdminTemple[]>([]);
  readonly loading = signal(true);
  readonly busy = signal(false);

  statusFilter = "all";
  readonly statuses = [
    "draft",
    "profile_pending",
    "kyc_pending",
    "kyc_approved",
    "payment_pending",
    "ready",
    "live",
    "suspended",
  ] as const;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.admin.superTemples(this.statusFilter).subscribe({
      next: ({ temples }) => {
        this.temples.set(temples);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.toast.notifyApiError(error);
        this.loading.set(false);
      },
    });
  }

  setStatus(status: string): void {
    this.statusFilter = status;
    this.load();
  }

  /** Flip a ready temple live (the final manual step of onboarding). */
  goLive(temple: AdminTemple): void {
    if (this.busy() || temple.status !== "ready") return;
    if (!confirm(`Flip "${temple.name}" to LIVE? Devotees will see it on the site immediately.`)) {
      return;
    }
    this.busy.set(true);
    this.admin.goLive(temple.id).subscribe({
      next: () => {
        this.toast.notify(`"${temple.name}" is now live.`);
        this.busy.set(false);
        this.load();
      },
      error: (error: unknown) => {
        this.toast.notifyApiError(error);
        this.busy.set(false);
      },
    });
  }

  /** Take a live temple off the public site. */
  suspend(temple: AdminTemple): void {
    if (this.busy() || temple.status !== "live") return;
    if (!confirm(`Suspend "${temple.name}"? It disappears from the public site until restored.`)) {
      return;
    }
    this.busy.set(true);
    this.admin.setTempleStatus(temple.id, "suspended").subscribe({
      next: () => {
        this.toast.notify(`"${temple.name}" suspended.`);
        this.busy.set(false);
        this.load();
      },
      error: (error: unknown) => {
        this.toast.notifyApiError(error);
        this.busy.set(false);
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
