import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterModule, Routes } from "@angular/router";
import { FormsModule } from "@angular/forms";
import { SharedModule } from "../../shared/shared.module";
import { TemplesPageComponent } from "./temples-page/temples-page.component";

const routes: Routes = [
  { path: "temples", component: TemplesPageComponent, title: "Temples | DivyaSeva" }
];

/**
 * Temples feature module (NgModule architecture — no standalone).
 * Public URLs are identical to the static prototype.
 */
@NgModule({
  declarations: [TemplesPageComponent],
  imports: [CommonModule, FormsModule, SharedModule, RouterModule.forChild(routes)],
})
export class TemplesModule {}
