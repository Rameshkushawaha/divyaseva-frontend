import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { ApiService } from "../../../core/api.service";
import { CheckoutService } from "../../../core/checkout.service";
import { ToastService } from "../../../core/toast.service";
import { PageAttrService } from "../../../shared/page-attr.service";
import { PACKAGE_DEVOTEES, PACKAGE_NAMES, TIME_NAMES } from "../../../core/models";
import type { Offering, Puja, PujaPackage, Temple } from "../../../core/models";

/**
 * book-puja.html — wizard step 1. The puja comes from the ?puja=
 * query param (locked select), with temple/date/time/package/devotee
 * controls, the "+ Add" offerings steppers and the live Dakshina
 * summary. Proceeding stores the CheckoutService.pujaCheckout signal
 * (the static page's sessionStorage handoff) and continues to
 * /fill-details.
 */
@Component({
  selector: "app-book-puja-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./book-puja-page.component.html",
  styleUrl: "./book-puja-page.component.scss",
})
export class BookPujaPageComponent implements OnInit {
  private pageAttr = inject(PageAttrService);
  private api = inject(ApiService);
  private checkoutSvc = inject(CheckoutService);
  private toast = inject(ToastService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  /**
   * Time slots from GET /api/puja-time-slots — option value is the slot
   * UUID (puja_time_slots.id) because bookings.time_slot_id is a UUID FK.
   * Seeded from the static TIME_NAMES map (start_time as the value) so the
   * dropdown still renders if the API is unreachable; the backend then
   * resolves that "HH:MM" alias to the real slot id.
   */
  readonly slots = signal<{ id: string; label: string }[]>(
    Object.entries(TIME_NAMES).map(([id, label]) => ({ id, label })),
  );
  readonly packageOptions = Object.entries(PACKAGE_NAMES).map(([code, name]) => ({
    code,
    name,
  }));

  readonly puja = signal<Puja | null>(null);
  readonly pujaOptions = signal<Puja[]>([]);
  readonly temples = signal<Temple[]>([]);
  readonly offerings = signal<Offering[]>([]);

  pujaSlug = "";
  temple = "";
  date = "";
  time = "";
  package: PujaPackage | "" = "individual";
  devotees = 1;

  ngOnInit(): void {
    this.pageAttr.set("book");
    const params = this.route.snapshot.queryParamMap;
    const slug = params.get("puja");
    if (!slug) {
      this.router.navigate(["/puja"], { replaceUrl: true });
      return;
    }
    const packageQuery = params.get("package") || "individual";
    const packageCode: PujaPackage =
      packageQuery in PACKAGE_DEVOTEES ? (packageQuery as PujaPackage) : "individual";

    // Keep an existing checkout for the same puja+package (it carries
    // previously added offerings); otherwise start fresh from the
    // query params — replaces the sessionStorage handoff.
    const existing = this.checkoutSvc.pujaCheckout();
    if (
      !existing ||
      existing.pujaSlug !== slug ||
      existing.packageCode !== packageCode
    ) {
      this.checkoutSvc.startPujaCheckout(slug, packageCode, {
        preferredDate: params.get("date") || undefined,
        time: params.get("time") || undefined,
        templeSlug: params.get("temple") || undefined,
      });
    }
    const checkout = this.checkoutSvc.pujaCheckout();
    this.pujaSlug = checkout?.pujaSlug || slug;
    this.package = checkout?.packageCode || packageCode;
    this.devotees = checkout?.devotees ?? PACKAGE_DEVOTEES[packageCode] ?? 1;
    this.date = checkout?.preferredDate || "";
    this.time = checkout?.time || "";
    this.temple = checkout?.templeSlug || "";

    this.api.puja(slug).subscribe({
      next: (r) => this.puja.set(r.puja),
      error: () => {
        this.toast.notifyError("Could not load the selected puja.");
        this.router.navigate(["/puja"], { replaceUrl: true });
      },
    });
    this.api.pujas().subscribe({
      next: (r) => this.pujaOptions.set(r.pujas),
      error: () => {},
    });
    this.api.temples().subscribe({
      next: (r) => this.temples.set(r.temples),
      error: () => {},
    });
    this.api.offerings().subscribe({
      next: (r) => this.offerings.set(r.offerings),
      error: () => {},
    });
    this.api.pujaTimeSlots().subscribe({
      next: (r) => {
        if (r.slots.length) {
          this.slots.set(r.slots.map((s) => ({ id: s.id, label: s.label })));
        }
      },
      error: () => {},
    });
  }

  todayIso(): string {
    return new Date().toISOString().slice(0, 10);
  }

  addonQuantity(offeringSlug: string): number {
    return this.checkoutSvc.pujaAddonQuantity(offeringSlug);
  }

  addonStep(offer: Offering, delta: number) {
    const next = Math.min(99, Math.max(0, this.addonQuantity(offer.slug) + delta));
    this.checkoutSvc.setPujaAddon(offer.slug, next);
  }

  onPackageChange() {
    const code = this.package as PujaPackage;
    if (PACKAGE_DEVOTEES[code]) this.devotees = PACKAGE_DEVOTEES[code];
    this.onDevoteesChange();
  }

  onDevoteesChange() {
    this.devotees = this.devoteesCount();
    this.checkoutSvc.updatePujaCheckout({
      packageCode: (this.package || "") as PujaCheckoutPackageCode,
      devotees: this.devotees,
    });
  }

  devoteesCount(): number {
    return Math.max(1, Math.min(99, Number(this.devotees) || 1));
  }

  summaryImage(): string {
    return this.puja()?.image || "assets/ritual-diya.svg";
  }

  summaryPujaTotal(): number {
    return (this.puja()?.price ?? 0) * this.devoteesCount();
  }

  packageName(): string {
    return PACKAGE_NAMES[this.package] || "Not selected";
  }

  timeName(): string {
    const time = this.time;
    if (!time) return "Not selected";
    const slot = this.slots().find((s) => s.id === time);
    return slot?.label || TIME_NAMES[time] || time;
  }

  templeName(): string {
    return this.temples().find((t) => t.slug === this.temple)?.name || "Not selected";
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

  addonsTotal(): number {
    return this.checkoutSvc.pujaAddonsTotal(this.offerings());
  }

  summaryTotal(): number {
    return this.summaryPujaTotal() + this.addonsTotal();
  }

  proceed() {
    const puja = this.puja();
    if (!puja || !this.pujaSlug) {
      this.toast.notifyError("Select a puja before continuing.");
      return;
    }
    const code = (this.package || "") as PujaCheckoutPackageCode;
    this.checkoutSvc.updatePujaCheckout({
      packageCode: code,
      preferredDate: this.date || undefined,
      time: this.time || undefined,
      templeSlug: this.temple || undefined,
      devotees: this.devoteesCount(),
    });
    this.router.navigate(["/fill-details"], {
      queryParams: { puja: puja.slug, package: code },
    });
  }
}

/** Alias so the empty-string package state stays type-safe. */
type PujaCheckoutPackageCode = PujaPackage | "";
