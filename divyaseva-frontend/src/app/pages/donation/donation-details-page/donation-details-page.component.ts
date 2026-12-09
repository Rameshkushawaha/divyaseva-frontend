import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject, signal } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { ApiService } from "../../../core/api.service";
import { AuthService } from "../../../core/auth.service";
import { LoginDialogService } from "../../../shared/login-dialog.service";
import { PageAttrService } from "../../../shared/page-attr.service";
import type { DonationCause } from "../../../core/models";

/**
 * donation-details.html — a single seva's detail page (image, intention,
 * description, suggested contribution, Donate Now hand-off into the
 * checkout wizard, about/impact/why sections, sample reviews and FAQs).
 */
@Component({
  selector: "app-donation-details-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./donation-details-page.component.html",
  styleUrl: "./donation-details-page.component.scss",
})
export class DonationDetailsPageComponent implements OnInit, OnDestroy {
  private pageAttr = inject(PageAttrService);
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private loginDialog = inject(LoginDialogService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  readonly cause = signal<DonationCause | null>(null);

  ngOnInit(): void {
    this.pageAttr.set("donation-details");
    const slug = this.route.snapshot.queryParamMap.get("cause");
    if (!slug) {
      this.router.navigate(["/donation"], { replaceUrl: true });
      return;
    }
    this.api.donationCause(slug).subscribe({
      next: (r) => {
        this.cause.set(r.cause);
        document.title = `${r.cause.name} | Seva Details | DivyaSeva`;
      },
      error: () => {
        this.router.navigate(["/donation"], { replaceUrl: true });
      },
    });
  }

  ngOnDestroy(): void {
    this.pageAttr.clear();
  }

  /** Same hand-off as the static #donation-detail-cta login gate. */
  async donateNow() {
    const cause = this.cause();
    if (!cause) return;
    const go = () =>
      this.router.navigate(["/donation-checkout"], {
        queryParams: { cause: cause.slug },
      });
    if (this.auth.isLoggedIn()) {
      go();
      return;
    }
    const result = await this.loginDialog.open({
      flowLabel: "CONTINUE YOUR DONATION",
      title: "Login to continue",
      selection: cause.name,
    });
    if (result) go();
  }
}
