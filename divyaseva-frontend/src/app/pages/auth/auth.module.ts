import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterModule, Routes } from "@angular/router";
import { FormsModule } from "@angular/forms";
import { SharedModule } from "../../shared/shared.module";
import { LoginPageComponent } from "./login-page/login-page.component";
import { StaffLoginPageComponent } from "./staff-login-page/staff-login-page.component";

const routes: Routes = [
  { path: "login", component: LoginPageComponent, title: "Login | DivyaSeva" },
  { path: "staff-login", component: StaffLoginPageComponent, title: "Staff Login | DivyaSeva" }
];

/**
 * Auth feature module (NgModule architecture — no standalone).
 * Public URLs are identical to the static prototype.
 */
@NgModule({
  declarations: [LoginPageComponent, StaffLoginPageComponent],
  imports: [CommonModule, FormsModule, SharedModule, RouterModule.forChild(routes)],
})
export class AuthModule {}
