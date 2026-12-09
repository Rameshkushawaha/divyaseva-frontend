import { Injectable, inject, signal } from "@angular/core";
import { Router } from "@angular/router";
import {
  PACKAGE_DEVOTEES,
  type ChadhavaCheckout,
  type PujaCheckout,
} from "./models";
import type { Offering } from "./models";

/**
 * Cross-page checkout state. The static prototype juggled
 * sessionStorage keys (aaradhya_puja_checkout_v1 /
 * aaradhya_chadhava_checkout_v1) between wizard pages; this service
 * holds the same state in memory and survives in-page navigation.
 */
@Injectable({ providedIn: "root" })
export class CheckoutService {
  private router = inject(Router);

  readonly pujaCheckout = signal<PujaCheckout | null>(null);
  readonly chadhavaCheckout = signal<ChadhavaCheckout | null>(null);

  /* ------------------------- puja booking ------------------------- */

  startPujaCheckout(
    pujaSlug: string,
    packageCode: PujaCheckout["packageCode"],
    options: Partial<PujaCheckout> = {},
  ): PujaCheckout {
    const checkout: PujaCheckout = {
      pujaSlug,
      packageCode,
      devotees: options.devotees ?? PACKAGE_DEVOTEES[packageCode] ?? 1,
      addons: options.addons ?? [],
      ...options,
    };
    this.pujaCheckout.set(checkout);
    return checkout;
  }

  updatePujaCheckout(patch: Partial<PujaCheckout>) {
    const current = this.pujaCheckout();
    if (current) this.pujaCheckout.set({ ...current, ...patch });
  }

  /** Addon quantity stepper (max 99, same rule as the prototype). */
  setPujaAddon(offeringSlug: string, quantity: number) {
    const current = this.pujaCheckout();
    if (!current) return;
    const addons = current.addons.filter((a) => a.offeringSlug !== offeringSlug);
    if (quantity > 0) addons.push({ offeringSlug, quantity });
    this.updatePujaCheckout({ addons });
  }

  pujaAddonQuantity(offeringSlug: string): number {
    return (
      this.pujaCheckout()?.addons.find((a) => a.offeringSlug === offeringSlug)
        ?.quantity ?? 0
    );
  }

  pujaAddonsTotal(catalog: Offering[]): number {
    const checkout = this.pujaCheckout();
    if (!checkout) return 0;
    return catalog.reduce((total, offer) => {
      const quantity =
        checkout.addons.find((a) => a.offeringSlug === offer.slug)?.quantity ?? 0;
      return total + offer.price * quantity;
    }, 0);
  }

  clearPujaCheckout() {
    this.pujaCheckout.set(null);
  }

  /* ---------------------- chadhava checkout ----------------------- */

  startChadhavaCheckout(campaign: ChadhavaCheckout["campaign"]) {
    this.chadhavaCheckout.set({
      campaign,
      packageCode: "individual",
      selectedServices: {},
    });
  }

  updateChadhavaCheckout(patch: Partial<ChadhavaCheckout>) {
    const current = this.chadhavaCheckout();
    if (current) this.chadhavaCheckout.set({ ...current, ...patch });
  }

  setChadhavaService(offeringSlug: string, quantity: number) {
    const current = this.chadhavaCheckout();
    if (!current) return;
    const services = { ...current.selectedServices };
    if (quantity > 0) services[offeringSlug] = quantity;
    else delete services[offeringSlug];
    this.updateChadhavaCheckout({ selectedServices: services });
  }

  clearChadhavaCheckout() {
    this.chadhavaCheckout.set(null);
  }

  /* ------------------------- login gates -------------------------- */

  /**
   * Sends the visitor to the login route, remembering where to come
   * back to (replaces the login-handoff sessionStorage keys).
   */
  continueAfterLogin: { route: string } | null = null;

  requireLogin(route: string) {
    this.continueAfterLogin = { route };
    this.router.navigate(["/login"], {
      queryParams: { continue: route },
    });
  }
}
