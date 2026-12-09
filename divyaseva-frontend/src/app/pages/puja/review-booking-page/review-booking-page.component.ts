import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { ApiService, CreateBookingInput } from "../../../core/api.service";
import { CheckoutService } from "../../../core/checkout.service";
import { ToastService } from "../../../core/toast.service";
import { PageAttrService } from "../../../shared/page-attr.service";
import { PACKAGE_NAMES, TIME_NAMES } from "../../../core/models";
import type { Offering, Puja, Temple } from "../../../core/models";

/**
 * review-booking.html — wizard step 3. Shows the saved puja checkout
 * for a final review and, on "Continue to payment", actually saves the
 * booking with POST /api/bookings (server recomputes totals), stores
 * the returned reference and moves to /payment-method.
 */
@Component({
  selector: "app-review-booking-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./review-booking-page.component.html",
  styleUrl: "./review-booking-page.component.scss",
})
export class ReviewBookingPageComponent implements OnInit {
  private pageAttr = inject(PageAttrService);
  private api = inject(ApiService);
  private checkoutSvc = inject(CheckoutService);
  private toast = inject(ToastService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  readonly submitting = signal(false);
  readonly puja = signal<Puja | null>(null);
  readonly temple = signal<Temple | null>(null);
  readonly offerings = signal<Offering[]>([]);
  /** Loaded for label lookup — checkout.time holds the slot UUID. */
  readonly slots = signal<{ id: string; label: string }[]>([]);

  private activePackage = "";

  ngOnInit(): void {
    this.pageAttr.set("review-booking");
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
    if (checkout.templeSlug) {
      this.api.temple(checkout.templeSlug).subscribe({
        next: (r) => this.temple.set(r.temple),
        error: () => {},
      });
    }
    this.api.offerings().subscribe({
      next: (r) => this.offerings.set(r.offerings),
      error: () => {},
    });
    this.api.pujaTimeSlots().subscribe({
      next: (r) => this.slots.set(r.slots.map((s) => ({ id: s.id, label: s.label }))),
      error: () => {},
    });
  }

  checkout() {
    return this.checkoutSvc.pujaCheckout();
  }

  packageName(): string {
    return PACKAGE_NAMES[this.activePackage] || "Not selected";
  }

  timeName(): string {
    const time = this.checkout()?.time || "";
    if (!time) return "Not selected";
    const slot = this.slots().find((s) => s.id === time);
    return slot?.label || TIME_NAMES[time] || time;
  }

  preferredDateText(): string {
    const date = this.checkout()?.preferredDate;
    return date ? this.prettyDate(date) : "Not selected";
  }

  templeName(): string {
    return this.temple()?.name || "Not selected";
  }

  /** Same "d MMM yyyy" formatting as the prettyDate pipe. */
  private prettyDate(value: string): string {
    const date = new Date(`${value}T00:00:00`);
    return Number.isNaN(date.getTime())
      ? value
      : date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  }

  private rupees(value: number): string {
    return `₹${Number(value || 0).toLocaleString("en-IN")}`;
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

  reviewRows(): { label: string; value: string }[] {
    const checkout = this.checkout();
    if (!checkout) return [];
    const rows: { label: string; value: string }[] = [
      { label: "Selected puja", value: this.puja()?.name || checkout.pujaSlug },
      { label: "Temple", value: this.templeName() },
      {
        label: "Preferred date",
        value: checkout.preferredDate ? this.prettyDate(checkout.preferredDate) : "Not selected",
      },
      { label: "Preferred time", value: this.timeName() },
      {
        label: "Package and participants",
        value: `${this.packageName()} · ${Number(checkout.devotees) || 1}`,
      },
      { label: "Participant name(s)", value: checkout.participants || "" },
      { label: "WhatsApp number", value: checkout.whatsappNumber || "" },
      { label: "Calling number", value: checkout.callingNumber || "" },
    ];
    if (checkout.gotra) rows.push({ label: "Gotra", value: checkout.gotra });
    rows.push({
      label: "Aashirwad Box",
      value: checkout.aashirwadBox === "yes" ? "Yes" : "No",
    });
    rows.push({ label: "Puja Dakshina", value: this.rupees(this.pujaTotal()) });
    return rows;
  }

  flowQueryParams(): Record<string, string> {
    const params: Record<string, string> = {
      puja: this.checkout()?.pujaSlug || "",
    };
    if (this.activePackage) params["package"] = this.activePackage;
    return params;
  }

  /** Save the booking: POST /api/bookings, then continue to payment. */
  submitBooking() {
    const checkout = this.checkout();
    if (!checkout || this.submitting()) return;
    this.submitting.set(true);
    const input: CreateBookingInput = {
      pujaSlug: checkout.pujaSlug,
      packageCode: checkout.packageCode,
      ...(checkout.templeSlug ? { templeSlug: checkout.templeSlug } : {}),
      preferredDate: checkout.preferredDate || "",
      ...(checkout.time ? { timeSlotId: checkout.time } : {}),
      devotees: Number(checkout.devotees) || 1,
      participants: checkout.participants || "",
      gotra: checkout.gotra || undefined,
      whatsappNumber: checkout.whatsappNumber || "",
      callingNumber: checkout.callingNumber || "",
      aashirwadBox: checkout.aashirwadBox === "yes",
      addons: checkout.addons,
    };
    this.api.createBooking(input).subscribe({
      next: (response) => {
        this.checkoutSvc.updatePujaCheckout({
          referenceNo: response.referenceNo,
          totalAmount: response.totalAmount,
        });
        this.submitting.set(false);
        this.toast.notify(
          (response as { message?: string }).message ||
            "Booking saved. Continue to the payment step.",
        );
        this.router.navigate(["/payment-method"], {
          queryParams: {
            puja: checkout.pujaSlug,
            ...(this.activePackage ? { package: this.activePackage } : {}),
          },
        });
      },
      error: (error) => {
        this.submitting.set(false);
        this.toast.notifyApiError(error);
      },
    });
  }
}
