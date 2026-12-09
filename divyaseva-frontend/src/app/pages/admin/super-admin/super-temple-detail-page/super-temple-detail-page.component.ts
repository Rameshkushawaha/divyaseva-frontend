import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import { Observable } from "rxjs";
import { AdminService } from "../../../../core/admin.service";
import { ToastService } from "../../../../core/toast.service";
import type { KycDocument, OrgTempleDetail, PaymentAccount } from "../../../../core/models";

/**
 * Super admin "Temple Review" screen (route temples/:id).
 *
 * Sections: header with go-live checklist, KYC document decisions
 * (reviewKyc), payment account verification (verifyPaymentAccount), a
 * read-only staff roster, and lifecycle actions (goLive / setTempleStatus).
 * Every mutation reloads the detail payload so chips stay truthful.
 */
@Component({
  selector: "app-super-temple-detail-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./super-temple-detail-page.component.html",
  styleUrl: "./super-temple-detail-page.component.scss",
})
export class SuperTempleDetailPageComponent implements OnInit {
  private admin = inject(AdminService);
  private toast = inject(ToastService);
  private route = inject(ActivatedRoute);

  readonly templeId = this.route.snapshot.paramMap.get("id") ?? "";

  readonly detail = signal<OrgTempleDetail | null>(null);
  readonly loading = signal(true);
  readonly busy = signal(false);

  /** Remarks draft per pending KYC document (docId → remarks text). */
  readonly kycRemarks: Record<string, string> = {};

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.admin.superTemple(this.templeId).subscribe({
      next: (data) => {
        this.detail.set(data);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.toast.notifyApiError(error);
        this.detail.set(null);
        this.loading.set(false);
      },
    });
  }

  /** Shared mutation runner: busy flag, toast, then a full refetch. */
  private mutate(action: Observable<unknown>, successText: string): void {
    if (this.busy()) return;
    this.busy.set(true);
    action.subscribe({
      next: () => {
        this.toast.notify(successText);
        this.busy.set(false);
        this.load();
      },
      error: (error: unknown) => {
        this.toast.notifyApiError(error);
        this.busy.set(false);
      },
    });
  }

  /** Approve / reject one pending KYC document, with optional remarks. */
  reviewKyc(doc: KycDocument, approve: boolean): void {
    if (doc.status !== "pending") return;
    const remarks = (this.kycRemarks[doc.id] || "").trim();
    this.mutate(
      this.admin.reviewKyc(doc.id, approve, remarks || undefined),
      `KYC document ${approve ? "approved" : "rejected"}.`,
    );
    if (!approve) delete this.kycRemarks[doc.id];
  }

  /** Verify / reject a payment account (UPI QR, gateway or bank transfer). */
  verifyAccount(account: PaymentAccount, approve: boolean): void {
    if (account.isVerified) return;
    this.mutate(
      this.admin.verifyPaymentAccount(account.id, approve),
      `Payment account ${approve ? "verified" : "rejected"}.`,
    );
  }

  /** Final manual step: flip a ready temple live. */
  goLive(): void {
    const temple = this.detail()?.temple;
    if (!temple || temple.status !== "ready") return;
    if (!confirm(`Flip "${temple.name}" to LIVE? Devotees will see it on the site immediately.`)) {
      return;
    }
    this.mutate(this.admin.goLive(temple.id), `"${temple.name}" is now live.`);
  }

  /** Take a live temple off the public site. */
  suspend(): void {
    const temple = this.detail()?.temple;
    if (!temple || temple.status !== "live") return;
    if (!confirm(`Suspend "${temple.name}"? It disappears from the public site until restored.`)) {
      return;
    }
    this.mutate(this.admin.setTempleStatus(temple.id, "suspended"), `"${temple.name}" suspended.`);
  }

  /** Bring a suspended temple back to ready (it does not auto re-live). */
  restore(): void {
    const temple = this.detail()?.temple;
    if (!temple || temple.status !== "suspended") return;
    this.mutate(this.admin.setTempleStatus(temple.id, "ready"), `"${temple.name}" restored to ready.`);
  }

  /** "upi_qr" -> "UPI QR". */
  methodLabel(method: string): string {
    return method.replace(/_/g, " ").toUpperCase();
  }

  /** UUIDs are truncated to 8 chars + "…" for table display. */
  truncate(id: string | null | undefined): string {
    if (!id) return "—";
    return id.length > 8 ? `${id.slice(0, 8)}…` : id;
  }
}
