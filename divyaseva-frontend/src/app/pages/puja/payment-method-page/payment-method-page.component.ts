import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { ApiService } from "../../../core/api.service";
import { CheckoutService } from "../../../core/checkout.service";
import { ToastService } from "../../../core/toast.service";
import { PageAttrService } from "../../../shared/page-attr.service";
import { PACKAGE_NAMES } from "../../../core/models";
import type { Offering, Puja } from "../../../core/models";

type PaymentMethod = "" | "upi" | "card" | "netbanking";

/**
 * payment-method.html — wizard step 4. Chooses upi/card/netbanking,
 * validates the demo card details like script.js and records the
 * choice with POST /api/payments/select against the booking reference
 * saved at the review step, then confirms the demo payment with
 * POST /api/payments/mock-confirm. Demo only: no money moves; the booking is
 * confirmed with status text and the visitor lands on /profile.
 */
@Component({
  selector: "app-payment-method-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./payment-method-page.component.html",
  styleUrl: "./payment-method-page.component.scss",
})
export class PaymentMethodPageComponent implements OnInit {
  private pageAttr = inject(PageAttrService);
  private api = inject(ApiService);
  private checkoutSvc = inject(CheckoutService);
  private toast = inject(ToastService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  readonly status = signal("");
  readonly submitting = signal(false);
  readonly puja = signal<Puja | null>(null);
  readonly offerings = signal<Offering[]>([]);

  /** UPI intent details returned by POST /api/payments/select (mapped defensively). */
  readonly upiInfo = signal<{ vpa: string; qrImageUrl: string | null; note?: string } | null>(
    null,
  );

  private activePackage = "";

  paymentMethod: PaymentMethod = "";
  upiApp = "";
  cardName = "";
  cardNumber = "";
  cardExpiry = "";
  cardCvv = "";
  bank = "";

  ngOnInit(): void {
    this.pageAttr.set("payment-method");
    const params = this.route.snapshot.queryParamMap;
    const slug = params.get("puja");
    const packageQuery = params.get("package") || "";
    if (!slug) {
      this.router.navigate(["/puja"], { replaceUrl: true });
      return;
    }
    const checkout = this.checkoutSvc.pujaCheckout();
    const complete =
      !!checkout &&
      checkout.pujaSlug === slug &&
      checkout.packageCode === packageQuery &&
      typeof checkout.participants === "string" &&
      checkout.participants !== "" &&
      typeof checkout.whatsappNumber === "string" &&
      checkout.whatsappNumber !== "" &&
      typeof checkout.callingNumber === "string" &&
      checkout.callingNumber !== "" &&
      (checkout.aashirwadBox === "yes" || checkout.aashirwadBox === "no");
    if (!complete) {
      this.router.navigate(["/fill-details"], {
        replaceUrl: true,
        queryParams: { puja: slug, ...(packageQuery ? { package: packageQuery } : {}) },
      });
      return;
    }
    this.activePackage = packageQuery;

    this.api.puja(slug).subscribe({
      next: (r) => this.puja.set(r.puja),
      error: () => {},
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
    return (this.puja()?.price ?? 0) * (Number(this.checkout()?.devotees) || 1);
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

  flowQueryParams(): Record<string, string> {
    const params: Record<string, string> = {
      puja: this.checkout()?.pujaSlug || "",
    };
    if (this.activePackage) params["package"] = this.activePackage;
    return params;
  }

  onCardNumberInput() {
    // Keep only digits and spaces, max 16 digits — mirrors script.js.
    const digits = this.cardNumber.replace(/\D/g, "").slice(0, 16);
    this.cardNumber = digits;
  }

  private fail(message: string) {
    this.status.set(message);
    this.toast.notifyError(message);
    this.submitting.set(false);
  }

  submitPayment() {
    if (this.submitting()) return;
    this.submitting.set(true);
    const checkout = this.checkout();
    if (!checkout) {
      this.status.set("Your booking details could not be loaded. Please return to the previous step and try again.");
      this.submitting.set(false);
      return;
    }
    if (!checkout.referenceNo) {
      this.fail("Your booking has not been saved yet. Please continue from the review step.");
      return;
    }
    const method = this.paymentMethod;
    if (!method) {
      this.fail("Choose a payment method (UPI, card or net banking).");
      return;
    }
    if (method === "upi" && !this.upiApp) {
      this.fail("Select a UPI app to continue.");
      return;
    }
    if (method === "netbanking" && !this.bank) {
      this.fail("Select your bank to continue.");
      return;
    }
    if (method === "card") {
      if (!this.cardName.trim()) {
        this.fail("Enter the name on the card.");
        return;
      }
      if (this.cardNumber.replace(/\D/g, "").length !== 16) {
        this.fail("Enter a 16-digit card number.");
        return;
      }
      const expiryMatch = this.cardExpiry.match(/^(0[1-9]|1[0-2])\/([0-9]{2})$/);
      if (!expiryMatch) {
        this.fail("Enter the card expiry date in MM/YY format.");
        return;
      }
      const month = Number(expiryMatch[1]);
      const year = 2000 + Number(expiryMatch[2]);
      const now = new Date();
      const expired =
        year < now.getFullYear() ||
        (year === now.getFullYear() && month < now.getMonth() + 1);
      if (expired) {
        this.fail("Enter a card expiry date that has not passed.");
        return;
      }
      if (!/^[0-9]{3,4}$/.test(this.cardCvv)) {
        this.fail("Enter a 3 or 4 digit CVV.");
        return;
      }
    }
    const referenceNo = checkout.referenceNo || "";
    this.api
      .selectPaymentMethod({
        requestType: "booking",
        referenceNo,
        method,
        ...(method === "upi" ? { upiApp: this.upiApp } : {}),
      })
      .subscribe({
        next: (response) => {
          // Defensive map: the UPI block is optional and may vary by backend.
          const upi = response?.upi;
          if (method === "upi" && upi && (upi.vpa || upi.qrImageUrl)) {
            this.upiInfo.set({
              vpa: upi.vpa || "",
              qrImageUrl: upi.qrImageUrl ?? null,
              note: upi.note,
            });
            this.status.set(
              "Scan the QR or pay to the UPI ID below, then confirm your demo payment.",
            );
            this.submitting.set(false);
            return;
          }
          this.confirmDemoPayment(referenceNo);
        },
        error: (error) => {
          this.submitting.set(false);
          this.toast.notifyApiError(error);
        },
      });
  }

  /** POST /api/payments/mock-confirm — flips the demo payment to paid. */
  confirmDemoPayment(referenceNo: string) {
    this.api.mockConfirmPayment(referenceNo).subscribe({
      next: () => {
        const message =
          "Demo only: your payment method is selected. No payment was initiated, and your booking is confirmed.";
        this.status.set(message);
        this.toast.notify(message);
        void this.router.navigateByUrl("/profile").then(() => {
          this.checkoutSvc.clearPujaCheckout();
          this.submitting.set(false);
        });
      },
      error: (error) => {
        this.submitting.set(false);
        this.toast.notifyApiError(error);
      },
    });
  }
}
