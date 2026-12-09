import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject, signal } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { AuthService } from "../../../core/auth.service";
import { ToastService } from "../../../core/toast.service";
import { CheckoutService } from "../../../core/checkout.service";
import { PageAttrService } from "../../../shared/page-attr.service";

/**
 * /login — full-page version of the shared "Login to continue" flow
 * (name + 10-digit mobile + OTP). Devotee self-registration: the first
 * OTP login creates the account automatically.
 */
@Component({
  selector: "app-login-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./login-page.component.html",
  styleUrl: "./login-page.component.scss",
})
export class LoginPageComponent implements OnInit, OnDestroy {
  private pageAttr = inject(PageAttrService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private checkout = inject(CheckoutService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  readonly step = signal<"details" | "otp">("details");
  readonly demoOtp = signal("");
  readonly otpNotice = signal(
    "This code is generated only for this browser session; it is not sent by SMS.",
  );

  name = "";
  phone = "";
  otp = "";

  ngOnInit(): void {
    this.pageAttr.set("login");
  }

  ngOnDestroy(): void {
    this.pageAttr.clear();
  }

  submitDetails() {
    const name = this.name.trim();
    const phone = this.phone.trim();
    if (!name || !/^[0-9]{10}$/.test(phone)) return;
    this.auth.requestOtp(phone, name).subscribe({
      next: (response) => {
        this.demoOtp.set(response.demoOtp ?? "");
        this.otp = "";
        this.step.set("otp");
      },
      error: (message) => this.toast.notifyApiError(message),
    });
  }

  submitOtp() {
    const code = this.otp.trim();
    if (!/^[0-9]{6}$/.test(code)) return;
    if (code !== this.demoOtp()) {
      this.otpNotice.set("That code does not match. Check the demo OTP above and try again.");
      return;
    }
    this.auth.verifyOtp(this.phone.trim(), code, this.name.trim()).subscribe({
      next: () => {
        this.toast.notify("Logged in successfully.");
        const redirect = this.route.snapshot.queryParamMap.get("redirect");
        if (this.checkout.continueAfterLogin?.route) {
          const target = this.checkout.continueAfterLogin.route;
          this.checkout.continueAfterLogin = null;
          this.router.navigateByUrl(target);
        } else if (redirect) {
          this.router.navigateByUrl(redirect);
        } else {
          this.router.navigateByUrl(this.auth.homeRoute());
        }
      },
      error: (message) => this.otpNotice.set(String(message)),
    });
  }

  backToDetails() {
    this.step.set("details");
    this.otpNotice.set(
      "This code is generated only for this browser session; it is not sent by SMS.",
    );
  }
}
