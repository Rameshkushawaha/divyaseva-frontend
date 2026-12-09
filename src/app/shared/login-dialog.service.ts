import { Injectable, signal } from "@angular/core";

/**
 * Coordinates the shared "Login to continue" modal (name + mobile +
 * OTP), replacing the four per-page login dialogs of the static
 * prototype with one reusable component. Awaiting open() resolves
 * with the verified phone/name, or null when dismissed.
 */
@Injectable({ providedIn: "root" })
export class LoginDialogService {
  readonly isOpen = signal(false);
  readonly step = signal<"details" | "otp">("details");
  readonly flowLabel = signal("CONTINUE TO YOUR PROFILE");
  readonly flowTitle = signal("Login to continue");
  readonly selection = signal<string | null>(null);
  readonly demoOtp = signal("");
  readonly notice = signal("");
  readonly otpNotice = signal("");

  private resolver: ((value: { name: string; phone: string } | null) => void) | null = null;

  open(options: { flowLabel?: string; title?: string; selection?: string } = {}): Promise<{
    name: string;
    phone: string;
  } | null> {
    if (this.resolver) this.resolver(null);
    this.flowLabel.set(options.flowLabel ?? "CONTINUE TO YOUR PROFILE");
    this.flowTitle.set(options.title ?? "Login to continue");
    this.selection.set(options.selection ?? null);
    this.step.set("details");
    this.notice.set(
      "Demo only: no SMS is sent. A sample OTP will appear in the next step.",
    );
    this.otpNotice.set(
      "This code is generated only for this browser session; it is not sent by SMS.",
    );
    this.isOpen.set(true);
    return new Promise((resolve) => {
      this.resolver = resolve;
    });
  }

  close(result: { name: string; phone: string } | null = null) {
    this.isOpen.set(false);
    const resolve = this.resolver;
    this.resolver = null;
    resolve?.(result);
  }

  requestOtp(demoOtp: string) {
    this.demoOtp.set(demoOtp);
    this.step.set("otp");
  }

  backToDetails() {
    this.step.set("details");
  }
}
