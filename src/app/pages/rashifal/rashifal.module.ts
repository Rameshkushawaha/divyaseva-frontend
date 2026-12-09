import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterModule, Routes } from "@angular/router";
import { FormsModule } from "@angular/forms";
import { SharedModule } from "../../shared/shared.module";
import { RashifalPageComponent } from "./rashifal-page/rashifal-page.component";

const routes: Routes = [
  { path: "rashifal", component: RashifalPageComponent, title: "Daily Rashifal | DivyaSeva" }
];

/**
 * Rashifal feature module (NgModule architecture — no standalone).
 * Public URLs are identical to the static prototype.
 */
@NgModule({
  declarations: [RashifalPageComponent],
  imports: [CommonModule, FormsModule, SharedModule, RouterModule.forChild(routes)],
})
export class RashifalModule {}
