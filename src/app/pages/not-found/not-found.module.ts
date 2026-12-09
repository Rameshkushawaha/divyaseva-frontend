import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterModule } from "@angular/router";
import { FormsModule } from "@angular/forms";
import { SharedModule } from "../../shared/shared.module";
import { NotFoundPageComponent } from "./not-found-page/not-found-page.component";

/**
 * Not Found feature module (NgModule architecture — no standalone).
 *
 * NOTE: this module does NOT register its own `**` route via
 * RouterModule.forChild. Angular 22 injects eagerly-imported forChild
 * route arrays into the ROUTES token BEFORE the RouterModule.forRoot
 * array, so a forChild `**` wildcard would shadow the lazily-loaded
 * staff areas (workspace / org-admin / super-admin) that live in the
 * forRoot config. The wildcard is registered as the LAST entry of
 * app.routes.ts (forRoot) instead; this module only declares the
 * component so it is available to the root injector.
 */
@NgModule({
  declarations: [NotFoundPageComponent],
  exports: [NotFoundPageComponent],
  imports: [CommonModule, FormsModule, SharedModule, RouterModule],
})
export class NotFoundModule {}
