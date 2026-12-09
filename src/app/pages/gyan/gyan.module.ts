import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterModule, Routes } from "@angular/router";
import { FormsModule } from "@angular/forms";
import { SharedModule } from "../../shared/shared.module";
import { GyanPageComponent } from "./gyan-page/gyan-page.component";

const routes: Routes = [
  { path: "gyan", component: GyanPageComponent, title: "Gyan | DivyaSeva" }
];

/**
 * Gyan feature module (NgModule architecture — no standalone).
 * Public URLs are identical to the static prototype.
 */
@NgModule({
  declarations: [GyanPageComponent],
  imports: [CommonModule, FormsModule, SharedModule, RouterModule.forChild(routes)],
})
export class GyanModule {}
