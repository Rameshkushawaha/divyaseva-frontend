import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { RouterModule } from "@angular/router";
import { RupeesPipe, PrettyDatePipe } from "./pipes/pipes";
import { SiteHeader } from "./site-header/site-header.component";
import { SiteFooter } from "./site-footer/site-footer.component";
import { ToastRegion } from "./toast-region/toast-region.component";
import { LoginDialog } from "./login-dialog/login-dialog.component";

/**
 * Shared building blocks used by every feature module: common Angular
 * directives/pipes/forms, the site header/footer/toasts/login dialog
 * and the money/date pipes from the static design system.
 */
@NgModule({
  declarations: [RupeesPipe, PrettyDatePipe, SiteHeader, SiteFooter, ToastRegion, LoginDialog],
  imports: [CommonModule, FormsModule, RouterModule],
  exports: [
    CommonModule,
    FormsModule,
    RouterModule,
    RupeesPipe,
    PrettyDatePipe,
    SiteHeader,
    SiteFooter,
    ToastRegion,
    LoginDialog,
  ],
})
export class SharedModule {}
