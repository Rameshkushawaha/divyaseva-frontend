import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, computed, inject, signal } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { ApiService } from "../../../core/api.service";
import { AuthService } from "../../../core/auth.service";
import { CheckoutService } from "../../../core/checkout.service";
import { ToastService } from "../../../core/toast.service";
import { PageAttrService } from "../../../shared/page-attr.service";
import type { ChadhavaCampaign, ChadhavaCheckout, Offering } from "../../../core/models";

interface SelectedService {
  offer: Offering;
  quantity: number;
}

/**
 * chadhava-booking.html — the 4-step Chadhava request wizard
 * (additional services, Sankalp details, review, payment). The checkout
 * state lives in CheckoutService; saving posts /api/chadhava-requests.
 */
@Component({
  selector: "app-chadhava-booking-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./chadhava-booking-page.component.html",
  styleUrl: "./chadhava-booking-page.component.scss",
})
export class ChadhavaBookingPageComponent implements OnInit, OnDestroy {
  private pageAttr = inject(PageAttrService);
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private checkout = inject(CheckoutService);
  private toast = inject(ToastService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  readonly campaign = signal<ChadhavaCampaign | null>(null);
  readonly offerings = signal<Offering[]>([]);
  readonly step = signal(1);
  readonly saving = signal(false);
  readonly saved = signal(false);
  readonly successMessage = signal("");

  readonly selectedServices = computed<SelectedService[]>(() => {
    const services = this.checkout.chadhavaCheckout()?.selectedServices ?? {};
    return this.offerings()
      .map((offer) => ({ offer, quantity: Number(services[offer.slug]) || 0 }))
      .filter((entry) => entry.quantity > 0);
  });
  readonly addonsTotal = computed(() =>
    this.selectedServices().reduce(
      (sum, entry) => sum + entry.offer.price * entry.quantity,
      0,
    ),
  );
  readonly grandTotal = computed(
    () => (this.campaign()?.amount ?? 0) + this.addonsTotal(),
  );

  devoteeName = "";
  devoteePhone = "";
  gotra = "";
  intention = "";
  paymentMethod = "";

  ngOnInit(): void {
    this.pageAttr.set("chadhava-booking");
    const slug = this.route.snapshot.queryParamMap.get("chadhava");
    const requestedPackage =
      this.route.snapshot.queryParamMap.get("package") || "individual";
    if (!slug || requestedPackage !== "individual") {
      this.router.navigate(["/chadhava"], { replaceUrl: true });
      return;
    }
    this.api.campaign(slug).subscribe({
      next: (r) => {
        this.campaign.set(r.campaign);
        this.offerings.set(r.offerings);
        document.title = `${r.campaign.name} | Chadhava Request | DivyaSeva`;
        const existing = this.checkout.chadhavaCheckout();
        if (!existing || existing.campaign.slug !== slug) {
          // Direct URL entry: build the checkout from the loaded campaign.
          this.checkout.startChadhavaCheckout(r.campaign);
        } else {
          this.checkout.updateChadhavaCheckout({ packageCode: "individual" });
        }
        const details = this.checkout.chadhavaCheckout()?.details;
        const user = this.auth.user();
        this.devoteeName = details?.name || user?.fullName || "";
        this.devoteePhone = details?.phone || user?.phone || "";
        this.gotra = details?.gotra || "";
        this.intention = details?.intention || "";
        this.paymentMethod = this.checkout.chadhavaCheckout()?.paymentMethod || "";
      },
      error: (error) => {
        this.toast.notifyApiError(error);
        this.router.navigate(["/chadhava"], { replaceUrl: true });
      },
    });
  }

  ngOnDestroy(): void {
    this.pageAttr.clear();
  }

  savedDetails(): ChadhavaCheckout["details"] {
    return this.checkout.chadhavaCheckout()?.details;
  }

  quantity(offeringSlug: string): number {
    const services = this.checkout.chadhavaCheckout()?.selectedServices ?? {};
    return Number(services[offeringSlug]) || 0;
  }

  changeService(offeringSlug: string, delta: number) {
    const current = this.quantity(offeringSlug);
    let next = current;
    if (delta < 0) next = current <= 1 ? 0 : current - 1;
    else if (current < 99) next = current + 1;
    this.checkout.setChadhavaService(offeringSlug, next);
  }

  setStep(nextStep: number) {
    this.step.set(nextStep);
    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => {
      const panelId =
        nextStep === 1
          ? "chadhava-booking--chadhava-booking-step-1"
          : nextStep === 2
            ? "chadhava-booking--chadhava-details-form"
            : nextStep === 3
              ? "chadhava-booking--chadhava-review-step"
              : "chadhava-booking--chadhava-payment-step";
      document
        .getElementById(panelId)
        ?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    });
  }

  /** Details form submit: validate, persist to the checkout, show review. */
  submitDetails() {
    const name = this.devoteeName.trim();
    const phone = this.devoteePhone.trim();
    if (!name) {
      this.toast.notifyError("Enter your name.");
      return;
    }
    if (!/^[0-9]{10}$/.test(phone)) {
      this.toast.notifyError("Enter a 10-digit mobile number.");
      return;
    }
    this.checkout.updateChadhavaCheckout({
      details: {
        name,
        phone,
        gotra: this.gotra.trim() || undefined,
        intention: this.intention.trim() || undefined,
      },
    });
    this.setStep(3);
  }

  updatePaymentMethod() {
    this.checkout.updateChadhavaCheckout({ paymentMethod: this.paymentMethod });
  }

  saveRequest() {
    const campaign = this.campaign();
    const details = this.checkout.chadhavaCheckout()?.details;
    if (!campaign) return;
    if (!details?.name || !details?.phone) {
      this.setStep(2);
      return;
    }
    if (!this.paymentMethod) {
      this.toast.notifyError("Choose a demo payment method to continue.");
      document.querySelector<HTMLElement>(".chadhava-payment-options")?.focus();
      return;
    }
    if (this.saving()) return;
    this.saving.set(true);
    const body = {
      campaignSlug: campaign.slug,
      devoteeName: details.name,
      phone: details.phone,
      gotra: details.gotra || undefined,
      intention: details.intention || undefined,
      addons: this.selectedServices().map(({ offer, quantity }) => ({
        offeringSlug: offer.slug,
        quantity,
      })),
      paymentMethod: this.paymentMethod,
    };
    this.api
      .createChadhavaRequest(body)
      .subscribe({
        next: (response) => {
          this.successMessage.set(
            `Your Chadhava request ${response.referenceNo} was saved to your profile. No temple service or payment was confirmed.`,
          );
          this.checkout.clearChadhavaCheckout();
          this.saved.set(true);
          this.toast.notify("Chadhava demo request saved to your profile.");
        },
        error: (error) => {
          this.saving.set(false);
          this.toast.notifyApiError(error);
        },
      });
  }
}
