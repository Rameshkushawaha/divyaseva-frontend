import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterModule, Routes } from "@angular/router";
import { FormsModule } from "@angular/forms";
import { SharedModule } from "../../shared/shared.module";
import { ContactPageComponent } from "./contact-page/contact-page.component";

const routes: Routes = [
  { path: "contact", component: ContactPageComponent, title: "Contact | DivyaSeva" }
];

/**
 * Contact feature module (NgModule architecture — no standalone).
 * Public URLs are identical to the static prototype.
 */
@NgModule({
  declarations: [ContactPageComponent],
  imports: [CommonModule, FormsModule, SharedModule, RouterModule.forChild(routes)],
})
export class ContactModule {}
