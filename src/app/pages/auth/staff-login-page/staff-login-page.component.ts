import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject, signal } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { AuthService } from "../../../core/auth.service";
import { ToastService } from "../../../core/toast.service";
import { PageAttrService } from "../../../shared/page-attr.service";

/**
 * /staff-login — password login for the platform + temple staff:
 * super admin, org admin, temple manager and pujari. Devotees keep the
 * OTP flow on /login. On success the user lands on their role dashboard.
 */
@Component({
  selector: "app-staff-login-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./staff-login-page.component.html",
  styleUrl: "./staff-login-page.component.scss",
})
export class StaffLoginPageComponent implements OnInit, OnDestroy {
  private pageAttr = inject(PageAttrService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  readonly busy = signal(false);
  readonly error = signal("");

  phone = "";
  password = "";

  /** Demo accounts seeded in backend/sql/seed-v2-multitenant.sql. */
  readonly demoAccounts = [
    { label: "Super Admin", phone: "9000000001", password: "Super@123" },
    { label: "Org Admin — Sanatan Dharma Trust", phone: "9000000002", password: "Org@123" },
    { label: "Org Admin — Kashi Devasthanam", phone: "9000000003", password: "Org@123" },
    { label: "Temple Manager — Mahakaleshwar", phone: "9000000004", password: "Manager@123" },
    { label: "Pujari — Mahakaleshwar", phone: "9000000006", password: "Pujari@123" },
  ];

  ngOnInit(): void {
    this.pageAttr.set("staff-login");
  }

  ngOnDestroy(): void {
    this.pageAttr.clear();
  }

  fill(account: { phone: string; password: string }) {
    this.phone = account.phone;
    this.password = account.password;
    this.error.set("");
  }

  submit() {
    const phone = this.phone.trim();
    if (!/^[0-9]{10}$/.test(phone) || this.password.length === 0) {
      this.error.set("Enter your 10-digit mobile number and password.");
      return;
    }
    this.busy.set(true);
    this.error.set("");
    this.auth.staffLogin(phone, this.password).subscribe({
      next: (user) => {
        this.busy.set(false);
        const roleNames = user.scopes.map((s) => s.role).join(", ") || user.role;
        this.toast.notify(`Welcome back, ${user.fullName} (${roleNames}).`);
        const redirect = this.route.snapshot.queryParamMap.get("redirect");
        this.router.navigateByUrl(redirect || this.auth.homeRoute());
      },
      error: (message) => {
        this.busy.set(false);
        this.error.set(String(message));
      },
    });
  }
}
