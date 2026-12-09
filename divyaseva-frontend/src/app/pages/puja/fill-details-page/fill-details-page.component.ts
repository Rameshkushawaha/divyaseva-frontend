import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { ApiService } from "../../../core/api.service";
import { AuthService } from "../../../core/auth.service";
import { CheckoutService } from "../../../core/checkout.service";
import { ToastService } from "../../../core/toast.service";
import { PageAttrService } from "../../../shared/page-attr.service";
import { PACKAGE_NAMES } from "../../../core/models";
import type { Offering, Puja } from "../../../core/models";

/**
 * fill-details.html — wizard step 2. Participant/sankalp details for
 * the CheckoutService.pujaCheckout selection: participants, gotra,
 * WhatsApp/calling numbers and the Aashirwad Box choice, with the
 * running bill summary on the side.
 */
@Component({
  selector: "app-fill-details-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./fill-details-page.component.html",
  styleUrl: "./fill-details-page.component.scss",
})
export class FillDetailsPageComponent implements OnInit {
  private pageAttr = inject(PageAttrService);
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private checkoutSvc = inject(CheckoutService);
  private toast = inject(ToastService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  readonly status = signal("");
  readonly puja = signal<Puja | null>(null);
  readonly offerings = signal<Offering[]>([]);

  private activePackage: string = "";

  whatsapp = "";
  callingNumber = "";
  participants = "";
  gotra = "";
  aashirwadBox: "" | "yes" | "no" = "";

  ngOnInit(): void {
    this.pageAttr.set("fill-details");
    const params = this.route.snapshot.queryParamMap;
    const slug = params.get("puja");
    const packageQuery = params.get("package") || "";
    if (!slug) {
      this.router.navigate(["/puja"], { replaceUrl: true });
      return;
    }
    const checkout = this.checkoutSvc.pujaCheckout();
    if (!checkout || checkout.pujaSlug !== slug || checkout.packageCode !== packageQuery) {
      this.router.navigate(["/book-puja"], {
        replaceUrl: true,
        queryParams: { puja: slug, ...(packageQuery ? { package: packageQuery } : {}) },
      });
      return;
    }
    this.activePackage = packageQuery;

    // Prefill: saved checkout details first, then the logged-in profile.
    const profile = this.auth.user();
    this.participants = checkout.participants || profile?.fullName || "";
    this.gotra = checkout.gotra || "";
    this.whatsapp = checkout.whatsappNumber || profile?.phone || "";
    this.callingNumber = checkout.callingNumber || profile?.phone || "";
    this.aashirwadBox =
      checkout.aashirwadBox === "yes" || checkout.aashirwadBox === "no"
        ? checkout.aashirwadBox
        : "";

    this.api.puja(slug).subscribe({
      next: (r) => this.puja.set(r.puja),
      error: () => this.status.set("Could not load your selected puja. Please go back and try again."),
    });
    this.api.offerings().subscribe({
      next: (r) => this.offerings.set(r.offerings),
      error: () => {},
    });
  }

  checkout() {
    return this.checkoutSvc.pujaCheckout();
  }

  packageName(): string {
    return PACKAGE_NAMES[this.activePackage] || "Not selected";
  }

  pujaTotal(): number {
    const price = this.puja()?.price ?? 0;
    return price * (Number(this.checkout()?.devotees) || 1);
  }

  selectedAddons(): { offer: Offering; quantity: number }[] {
    const checkout = this.checkoutSvc.pujaCheckout();
    const catalog = this.offerings();
    if (!checkout || !catalog.length) return [];
    return catalog
      .map((offer) => ({
        offer,
        quantity:
          checkout.addons.find((a) => a.offeringSlug === offer.slug)?.quantity ?? 0,
      }))
      .filter((entry) => entry.quantity > 0);
  }

  offeringsTotal(): number {
    return this.checkoutSvc.pujaAddonsTotal(this.offerings());
  }

  grandTotal(): number {
    return this.pujaTotal() + this.offeringsTotal();
  }

  backQueryParams(): Record<string, string> {
    const checkout = this.checkoutSvc.pujaCheckout();
    const params: Record<string, string> = { puja: checkout?.pujaSlug || "" };
    if (this.activePackage) params["package"] = this.activePackage;
    return params;
  }

  submitDetails() {
    const checkout = this.checkoutSvc.pujaCheckout();
    if (!checkout) {
      this.status.set("Your puja selection could not be loaded. Go back and try again.");
      return;
    }
    const participants = this.participants.trim();
    const gotra = this.gotra.trim();
    const whatsapp = this.whatsapp.trim();
    const calling = this.callingNumber.trim();
    if (!participants) {
      this.status.set("Enter the names of the participating members.");
      this.toast.notifyError("Enter the names of the participating members.");
      return;
    }
    if (!/^[0-9]{10}$/.test(whatsapp)) {
      this.status.set("Enter a 10-digit WhatsApp number.");
      this.toast.notifyError("Enter a 10-digit WhatsApp number.");
      return;
    }
    if (!/^[0-9]{10}$/.test(calling)) {
      this.status.set("Enter a 10-digit calling number.");
      this.toast.notifyError("Enter a 10-digit calling number.");
      return;
    }
    if (this.aashirwadBox !== "yes" && this.aashirwadBox !== "no") {
      this.status.set("Choose whether you would like to receive the Aashirwad Box.");
      this.toast.notifyError("Choose whether you would like to receive the Aashirwad Box.");
      return;
    }
    this.checkoutSvc.updatePujaCheckout({
      participants,
      gotra: gotra || undefined,
      whatsappNumber: whatsapp,
      callingNumber: calling,
      aashirwadBox: this.aashirwadBox,
    });
    this.router.navigate(["/review-booking"], {
      queryParams: { puja: checkout.pujaSlug, package: this.activePackage || undefined },
    });
  }
}
