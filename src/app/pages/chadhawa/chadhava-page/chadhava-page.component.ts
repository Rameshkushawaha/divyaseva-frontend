import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject, signal } from "@angular/core";
import { Router } from "@angular/router";
import { ApiService } from "../../../core/api.service";
import { AuthService } from "../../../core/auth.service";
import { CheckoutService } from "../../../core/checkout.service";
import { ToastService } from "../../../core/toast.service";
import { LoginDialogService } from "../../../shared/login-dialog.service";
import { PageAttrService } from "../../../shared/page-attr.service";
import type { ChadhavaCampaign, Faq, SampleReview } from "../../../core/models";

/**
 * chadhava.html — Chadhava listings with category filter chips, live
 * search, campaign cards with schedule countdowns, login-gated
 * booking hand-off, "About Chadhava", "How Chadhava Works", reviews
 * and FAQs. Catalogue data comes from /api/campaigns.
 */
@Component({
  selector: "app-chadhava-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./chadhava-page.component.html",
  styleUrl: "./chadhava-page.component.scss",
})
export class ChadhavaPageComponent implements OnInit, OnDestroy {
  private pageAttr = inject(PageAttrService);
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private checkout = inject(CheckoutService);
  private loginDialog = inject(LoginDialogService);
  private toast = inject(ToastService);
  private router = inject(Router);

  readonly filters = [
    { value: "all", label: "All Chadhavas" },
    { value: "ritual", label: "Temple rituals" },
    { value: "seva", label: "Community seva" },
    { value: "festival", label: "Festivals" },
  ];

  readonly campaigns = signal<ChadhavaCampaign[]>([]);
  readonly total = signal(0);
  readonly loading = signal(true);
  readonly reviews = signal<SampleReview[]>([]);
  readonly faqs = signal<Faq[]>([]);

  filter = "all";
  searchQuery = "";

  ngOnInit(): void {
    this.pageAttr.set("chadhava");
    this.loadCampaigns();
    this.api.reviews("chadhava").subscribe({
      next: (r) => this.reviews.set(r.reviews),
      error: () => {},
    });
    this.api.faqs("chadhava").subscribe({
      next: (r) => this.faqs.set(r.faqs),
      error: () => {},
    });
  }

  ngOnDestroy(): void {
    this.pageAttr.clear();
  }

  loadCampaigns() {
    this.loading.set(true);
    this.api.campaigns(this.filter, this.searchQuery).subscribe({
      next: (r) => {
        this.campaigns.set(r.campaigns);
        this.total.set(r.total);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.notifyError("Could not load Chadhava listings. Please try again.");
      },
    });
  }

  setFilter(value: string) {
    this.filter = value;
    this.loadCampaigns();
  }

  /** "Date begins in Xd Yh" — same wording as the static prototype. */
  countdown(campaign: ChadhavaCampaign): string {
    if (!campaign.event_date) return "Date not available";
    const eventDate = new Date(`${campaign.event_date}T00:00:00`);
    if (Number.isNaN(eventDate.getTime())) return "Date not available";
    const remaining = eventDate.getTime() - Date.now();
    if (remaining <= 0) return "Scheduled date reached or passed";
    const days = Math.floor(remaining / 86400000);
    const hours = Math.floor((remaining % 86400000) / 3600000);
    return days > 0
      ? `Date begins in ${days}d ${hours}h`
      : `Date begins in ${hours}h`;
  }

  async selectCampaign(campaign: ChadhavaCampaign) {
    // Same hand-off as the static flow: start the checkout first, then
    // either go straight to the wizard or gate it behind the login dialog.
    this.checkout.startChadhavaCheckout(campaign);
    if (this.auth.isLoggedIn()) {
      this.goToBooking(campaign.slug);
      return;
    }
    const result = await this.loginDialog.open({
      flowLabel: "CONTINUE TO BOOKING",
      title: "Login to continue",
      selection: campaign.name,
    });
    if (result) this.goToBooking(campaign.slug);
  }

  private goToBooking(slug: string) {
    this.router.navigate(["/chadhava-booking"], {
      queryParams: { chadhava: slug, package: "individual" },
    });
  }

  avatarName(index: number): string {
    return ["one", "two", "three", "four", "five", "six"][index % 6];
  }

  initials(name: string): string {
    return name
      .split(/\s+/)
      .map((part) => part[0] || "")
      .join("")
      .toUpperCase()
      .slice(0, 2);
  }
}
