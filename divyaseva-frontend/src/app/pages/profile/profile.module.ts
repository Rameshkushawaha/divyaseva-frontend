import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterModule, Routes } from "@angular/router";
import { FormsModule } from "@angular/forms";
import { SharedModule } from "../../shared/shared.module";
import { ProfilePageComponent } from "./profile-page/profile-page.component";

const routes: Routes = [
  { path: "profile", component: ProfilePageComponent, title: "My Profile | DivyaSeva" }
];

/**
 * Profile feature module (NgModule architecture — no standalone).
 * Public URLs are identical to the static prototype.
 */
@NgModule({
  declarations: [ProfilePageComponent],
  imports: [CommonModule, FormsModule, SharedModule, RouterModule.forChild(routes)],
})
export class ProfileModule {}
