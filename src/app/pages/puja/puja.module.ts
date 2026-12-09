import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterModule, Routes } from "@angular/router";
import { FormsModule } from "@angular/forms";
import { SharedModule } from "../../shared/shared.module";
import { PujaPageComponent } from "./puja-page/puja-page.component";
import { PujaDetailsPageComponent } from "./puja-details-page/puja-details-page.component";
import { BookPujaPageComponent } from "./book-puja-page/book-puja-page.component";
import { FillDetailsPageComponent } from "./fill-details-page/fill-details-page.component";
import { ReviewBookingPageComponent } from "./review-booking-page/review-booking-page.component";
import { PaymentMethodPageComponent } from "./payment-method-page/payment-method-page.component";

const routes: Routes = [
  { path: "puja", component: PujaPageComponent, title: "Puja & Prayers | DivyaSeva" },
  { path: "puja-details", component: PujaDetailsPageComponent, title: "Puja Details | DivyaSeva" },
  { path: "book-puja", component: BookPujaPageComponent, title: "Book a Puja | DivyaSeva" },
  { path: "fill-details", component: FillDetailsPageComponent, title: "Devotee Details | DivyaSeva" },
  { path: "review-booking", component: ReviewBookingPageComponent, title: "Review Booking | DivyaSeva" },
  { path: "payment-method", component: PaymentMethodPageComponent, title: "Payment Method | DivyaSeva" }
];

/**
 * Puja feature module (NgModule architecture — no standalone).
 * Public URLs are identical to the static prototype.
 */
@NgModule({
  declarations: [PujaPageComponent, PujaDetailsPageComponent, BookPujaPageComponent, FillDetailsPageComponent, ReviewBookingPageComponent, PaymentMethodPageComponent],
  imports: [CommonModule, FormsModule, SharedModule, RouterModule.forChild(routes)],
})
export class PujaModule {}
