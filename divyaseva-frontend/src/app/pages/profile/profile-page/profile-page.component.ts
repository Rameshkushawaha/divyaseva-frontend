import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  OnInit,
  computed,
  inject,
  signal,
} from "@angular/core";
import { Router } from "@angular/router";
import { ApiService } from "../../../core/api.service";
import { AuthService } from "../../../core/auth.service";
import { ToastService } from "../../../core/toast.service";
import type {
  MyBooking,
  MyChadhavaRequest,
  MyDonation,
} from "../../../core/models";

interface RequestRow {
  type: "booking" | "offering" | "donation";
  label: string;
  detail: string;
  reference: string;
  total: number;
  when: string;
  icon: string;
}

/**
 * profile.html — "A place for your prayers." Shows the login card for
 * guests (login is OTP-based now, so it links to /login) and the
 * dashboard for logged-in devotees: profile-details form (PUT
 * /api/auth/me), activity stat cards, request history tabs merging
 * /api/bookings/mine + /api/chadhava-requests/mine +
 * /api/donations/mine, payment-history note and logout.
 */
@Component({
  selector: "app-profile-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./profile-page.component.html",
  styleUrl: "./profile-page.component.scss",
})
export class ProfilePageComponent implements OnInit, OnDestroy {
  readonly auth = inject(AuthService);
  private api = inject(ApiService);
  private toast = inject(ToastService);
  private router = inject(Router);

  readonly bookings = signal<MyBooking[]>([]);
  readonly chadhavaRequests = signal<MyChadhavaRequest[]>([]);
  readonly donations = signal<MyDonation[]>([]);
  readonly tab = signal<"all" | "booking" | "offering" | "donation">("all");

  readonly tabs = [
    { value: "all", label: "All history" },
    { value: "booking", label: "Puja bookings" },
    { value: "offering", label: "Chadhava" },
    { value: "donation", label: "Donations" },
  ] as const;

  /* Profile-details form */
  detailsName = "";
  detailsPhone = "";
  detailsEmail = "";
  detailsGender = "";
  detailsBirthDate = "";
  detailsBirthplace = "";

  /** Merged activity list, newest first (same ordering as the API). */
  readonly allRequests = computed<RequestRow[]>(() => {
    const rows: RequestRow[] = [];
    for (const booking of this.bookings()) {
      const addons = (booking.addons || [])
        .map((addon) => `${addon.name} × ${addon.quantity}`)
        .join(", ");
      const parts = [
        `${booking.devotees} devotee(s)`,
        booking.package_name ? ` · ${booking.package_name}` : "",
        booking.time_label ? ` · ${booking.time_label}` : "",
        addons ? ` · Additional services: ${addons}` : "",
        ` · Preferred: ${this.prettyDate(booking.preferred_date)}`,
      ];
      rows.push({
        type: "booking",
        label: booking.puja_name || "Puja request",
        detail: parts.join(""),
        reference: booking.reference_no,
        total: booking.total_amount,
        when: booking.created_at,
        icon: "calendar",
      });
    }
    for (const request of this.chadhavaRequests()) {
      const items = (request.addons || [])
        .map((addon) => `${addon.name} × ${addon.quantity}`)
        .join(", ");
      rows.push({
        type: "offering",
        label: request.campaign_name || "Chadhava offering request",
        detail: items,
        reference: request.reference_no,
        total: request.total_amount,
        when: request.created_at,
        icon: "flower",
      });
    }
    for (const donation of this.donations()) {
      rows.push({
        type: "donation",
        label: donation.cause_name || "Donation",
        detail:
          [donation.seva_type, donation.purpose].filter(Boolean).join(" · ") ||
          "Donation request",
        reference: donation.reference_no,
        total: donation.amount,
        when: donation.created_at,
        icon: "heart",
      });
    }
    return rows.sort(
      (a, b) =>
        new Date(b.when).getTime() - new Date(a.when).getTime(),
    );
  });

  readonly visibleRequests = computed<RequestRow[]>(() => {
    const currentTab = this.tab();
    const rows = this.allRequests();
    return currentTab === "all"
      ? rows
      : rows.filter((row) => row.type === currentTab);
  });

  ngOnInit(): void {
    document.body.dataset["page"] = "profile";
    const user = this.auth.user();
    if (user) {
      this.prefillDetails(user);
      this.loadRequests();
    }
  }

  ngOnDestroy(): void {
    delete document.body.dataset["page"];
  }

  private prefillDetails(user: {
    fullName: string;
    phone: string;
    email: string | null;
    gender: string | null;
    birthDate: string | null;
    birthplace: string | null;
  }) {
    this.detailsName = user.fullName || "";
    this.detailsPhone = user.phone || "";
    this.detailsEmail = user.email || "";
    this.detailsGender = user.gender || "";
    this.detailsBirthDate = user.birthDate || "";
    this.detailsBirthplace = user.birthplace || "";
  }

  private loadRequests() {
    this.api.myBookings().subscribe({
      next: (r) => this.bookings.set(r.bookings || []),
      error: () => {},
    });
    this.api.myChadhavaRequests().subscribe({
      next: (r) => this.chadhavaRequests.set(r.requests || []),
      error: () => {},
    });
    this.api.myDonations().subscribe({
      next: (r) => this.donations.set(r.donations || []),
      error: () => {},
    });
  }

  setTab(value: "all" | "booking" | "offering" | "donation") {
    this.tab.set(value);
  }

  saveDetails() {
    const fullName = this.detailsName.trim();
    if (!fullName) {
      this.toast.notifyError("Enter your name.");
      return;
    }
    this.auth
      .updateProfile({
        fullName,
        phone: this.detailsPhone.trim(),
        email: this.detailsEmail.trim() || undefined,
        gender: this.detailsGender || undefined,
        birthDate: this.detailsBirthDate || undefined,
        birthplace: this.detailsBirthplace.trim() || undefined,
      })
      .subscribe({
        next: (user) => {
          this.prefillDetails(user);
          this.toast.notify("Profile details saved.");
        },
        error: (error) => this.toast.notifyApiError(error),
      });
  }

  logout() {
    if (!window.confirm("Log out of DivyaSeva?")) return;
    this.auth.logout();
    this.router.navigate(["/login"]);
  }

  /** Same formatting as the PrettyDatePipe, for detail strings. */
  private prettyDate(value: string | null | undefined): string {
    if (!value) return "";
    const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }
}
