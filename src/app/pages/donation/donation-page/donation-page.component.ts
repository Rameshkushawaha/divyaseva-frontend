import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject, signal } from "@angular/core";
import { Router } from "@angular/router";
import { ApiService } from "../../../core/api.service";
import { AuthService } from "../../../core/auth.service";
import { LoginDialogService } from "../../../shared/login-dialog.service";
import { PageAttrService } from "../../../shared/page-attr.service";
import type { DonationCause, Faq, SampleReview } from "../../../core/models";

/**
 * donation.html — donation hero, EXPLORE BY CATEGORY static cards and
 * the "OFFER WITH INTENTION" grid of seva cards from
 * /api/donation-causes, with login-gated selection, reviews and FAQs.
 */
@Component({
  selector: "app-donation-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./donation-page.component.html",
  styleUrl: "./donation-page.component.scss",
})
export class DonationPageComponent implements OnInit, OnDestroy {
  private pageAttr = inject(PageAttrService);
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private loginDialog = inject(LoginDialogService);
  private router = inject(Router);

  readonly causes = signal<DonationCause[]>([]);
  readonly reviews = signal<SampleReview[]>([]);
  readonly faqs = signal<Faq[]>([]);

  ngOnInit(): void {
    this.pageAttr.set("donation");
    this.api.donationCauses().subscribe({
      next: (r) => this.causes.set(r.causes),
      error: () => {},
    });
    this.api.reviews("donation").subscribe({
      next: (r) => this.reviews.set(r.reviews),
      error: () => {},
    });
    this.api.faqs("donation").subscribe({
      next: (r) => this.faqs.set(r.faqs),
      error: () => {},
    });
  }

  ngOnDestroy(): void {
    this.pageAttr.clear();
  }

  /** Logged-in visitors go straight to checkout; others see the login dialog. */
  async guardCause(event: Event, cause: DonationCause) {
    event.preventDefault();
    const go = () =>
      this.router.navigate(["/donation-checkout"], {
        queryParams: { cause: cause.slug },
      });
    if (this.auth.isLoggedIn()) {
      go();
      return;
    }
    const result = await this.loginDialog.open({
      flowLabel: "CONTINUE TO DONATION",
      title: "Login to continue",
      selection: cause.name,
    });
    if (result) go();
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
