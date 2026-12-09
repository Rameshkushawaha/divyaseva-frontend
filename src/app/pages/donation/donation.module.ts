import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterModule, Routes } from "@angular/router";
import { FormsModule } from "@angular/forms";
import { SharedModule } from "../../shared/shared.module";
import { DonationPageComponent } from "./donation-page/donation-page.component";
import { DonationDetailsPageComponent } from "./donation-details-page/donation-details-page.component";
import { DonationCheckoutPageComponent } from "./donation-checkout-page/donation-checkout-page.component";

const routes: Routes = [
  { path: "donation", component: DonationPageComponent, title: "Donate | DivyaSeva" },
  { path: "donation-details", component: DonationDetailsPageComponent, title: "Donation Seva | DivyaSeva" },
  { path: "donation-checkout", component: DonationCheckoutPageComponent, title: "Donation Checkout | DivyaSeva" }
];

/**
 * Donation feature module (NgModule architecture — no standalone).
 * Public URLs are identical to the static prototype.
 */
@NgModule({
  declarations: [DonationPageComponent, DonationDetailsPageComponent, DonationCheckoutPageComponent],
  imports: [CommonModule, FormsModule, SharedModule, RouterModule.forChild(routes)],
})
export class DonationModule {}
