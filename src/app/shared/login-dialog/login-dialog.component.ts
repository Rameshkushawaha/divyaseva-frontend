import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewChild,
  inject,
  effect,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { AuthService } from "../../core/auth.service";
import { ToastService } from "../../core/toast.service";
import { LoginDialogService } from "../login-dialog.service";

/**
 * Shared "Login to continue" modal — same look and flow as the
 * static puja-login / profile-login dialogs: step 1 collects the
 * name and 10-digit mobile, step 2 verifies the demo OTP.
 */
@Component({
  standalone: false,
  selector: "app-login-dialog",
  templateUrl: "./login-dialog.component.html",
  styleUrl: "./login-dialog.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
  })
export class LoginDialog {
  readonly login = inject(LoginDialogService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  name = "";
  phone = "";
  otp = "";

  @ViewChild("otpForm") otpForm?: ElementRef;

  constructor() {
    // Reset the fields whenever the dialog opens.
    effect(() => {
      if (this.login.isOpen() && this.login.step() === "details") {
        this.otp = "";
      }
    });
  }

  onBackdrop(event: Event) {
    if (event.target === event.currentTarget) this.login.close(null);
  }

  submitDetails() {
    const name = this.name.trim();
    const phone = this.phone.trim();
    if (!name || !/^[0-9]{10}$/.test(phone)) return;
    this.auth
      .requestOtp(phone, name)
      .subscribe({
        next: (response) => {
          this.login.requestOtp(response.demoOtp ?? "");
          this.otp = "";
        },
        error: (message) => {
          this.login.notice.set(String(message));
          this.toast.notifyApiError(message);
        },
      });
  }

  submitOtp() {
    const code = this.otp.trim();
    if (!/^[0-9]{6}$/.test(code)) return;
    if (code !== this.login.demoOtp()) {
      this.login.otpNotice.set(
        "That code does not match. Check the demo OTP above and try again.",
      );
      return;
    }
    const phone = this.phone.trim();
    const name = this.name.trim();
    this.auth.verifyOtp(phone, code, name).subscribe({
      next: () => {
        this.login.close({ name, phone });
      },
      error: (message) => {
        this.login.otpNotice.set(String(message));
      },
    });
  }
}
