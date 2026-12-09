import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterModule, Routes } from "@angular/router";
import { FormsModule } from "@angular/forms";
import { SharedModule } from "../../shared/shared.module";
import { ChadhavaPageComponent } from "./chadhava-page/chadhava-page.component";
import { ChadhavaBookingPageComponent } from "./chadhava-booking-page/chadhava-booking-page.component";

const routes: Routes = [
  { path: "chadhava", component: ChadhavaPageComponent, title: "Chadhava & Seva | DivyaSeva" },
  { path: "chadhava-booking", component: ChadhavaBookingPageComponent, title: "Chadhava Request | DivyaSeva" }
];

/**
 * Chadhawa feature module (NgModule architecture — no standalone).
 * Public URLs are identical to the static prototype.
 */
@NgModule({
  declarations: [ChadhavaPageComponent, ChadhavaBookingPageComponent],
  imports: [CommonModule, FormsModule, SharedModule, RouterModule.forChild(routes)],
})
export class ChadhawaModule {}
