import { ChangeDetectionStrategy, Component, Input } from "@angular/core";

/**
 * Colored status chip used across staff dashboards (booking status,
 * onboarding status, KYC state, payment state...). Classes map to the
 * shared design tokens in src/styles.css (.chip + variants).
 */
@Component({
  selector: "app-status-chip",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./status-chip.component.html",
  styleUrl: "./status-chip.component.scss",
})
export class StatusChipComponent {
  /** Raw status string, e.g. "pending" | "live" | "kyc_pending" | "paid". */
  @Input({ required: true }) status: string = "";

  /** tone for the chip: good | warn | bad | neutral (auto-detected). */
  @Input() tone: "good" | "warn" | "bad" | "neutral" | "auto" = "auto";

  /** "kyc_pending" -> "KYC PENDING". */
  get label(): string {
    return (this.status || "—").replace(/_/g, " ").toUpperCase();
  }

  get toneClass(): string {
    if (this.tone !== "auto") return this.tone;
    const s = this.status;
    const good = ["live", "ready", "approved", "confirmed", "paid", "completed", "performed", "active"];
    const bad = ["suspended", "rejected", "cancelled", "failed", "inactive"];
    const warn = [
      "pending", "kyc_pending", "payment_pending", "draft", "profile_pending",
      "kyc_approved", "unassigned", "invited", "scheduled", "in_progress", "initiated", "selected",
    ];
    if (good.includes(s)) return "good";
    if (bad.includes(s)) return "bad";
    if (warn.includes(s)) return "warn";
    return "neutral";
  }
}
