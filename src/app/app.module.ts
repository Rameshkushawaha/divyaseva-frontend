import { NgModule } from "@angular/core";
import { BrowserModule } from "@angular/platform-browser";
import { HttpClientModule, HTTP_INTERCEPTORS } from "@angular/common/http";
import { RouterModule } from "@angular/router";

import { routes } from "./app.routes";
import { AppComponent } from "./app.component";
import { AuthInterceptor } from "./core/auth.interceptor";

import { SharedModule } from "./shared/shared.module";
import { HomeModule } from "./pages/home/home.module";
import { PujaModule } from "./pages/puja/puja.module";
import { ChadhawaModule } from "./pages/chadhawa/chadhawa.module";
import { DonationModule } from "./pages/donation/donation.module";
import { TemplesModule } from "./pages/temples/temples.module";
import { GyanModule } from "./pages/gyan/gyan.module";
import { RashifalModule } from "./pages/rashifal/rashifal.module";
import { ContactModule } from "./pages/contact/contact.module";
import { AuthModule } from "./pages/auth/auth.module";
import { ProfileModule } from "./pages/profile/profile.module";
import { NotFoundModule } from "./pages/not-found/not-found.module";

/**
 * Root module (classic NgModule architecture — no standalone components).
 * Public feature modules are imported eagerly and register their flat
 * routes; NotFoundModule is intentionally LAST so its '**' wildcard
 * stays at the end of the merged route table.
 */
@NgModule({
  declarations: [AppComponent],
  imports: [
    BrowserModule,
    HttpClientModule,
    RouterModule.forRoot(routes, { scrollPositionRestoration: "enabled" }),
    SharedModule,
    HomeModule,
    PujaModule,
    ChadhawaModule,
    DonationModule,
    TemplesModule,
    GyanModule,
    RashifalModule,
    ContactModule,
    AuthModule,
    ProfileModule,
    NotFoundModule,
  ],
  providers: [{ provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true }],
  bootstrap: [AppComponent],
})
export class AppModule {}
