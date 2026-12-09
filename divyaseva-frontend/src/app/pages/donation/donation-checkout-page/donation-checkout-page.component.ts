import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, computed, inject, signal } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { ApiService } from "../../../core/api.service";
import { AuthService } from "../../../core/auth.service";
import { ToastService } from "../../../core/toast.service";
import { PageAttrService } from "../../../shared/page-attr.service";
import type { DonationCause } from "../../../core/models";

/**
 * donation-checkout.html — the 4-step donation wizard (select seva +
 * amount, fill details with state/city cascade and demo captcha, final
 * review, demo payment) saving the intention via POST /api/donations.
 */
@Component({
  selector: "app-donation-checkout-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./donation-checkout-page.component.html",
  styleUrl: "./donation-checkout-page.component.scss",
})
export class DonationCheckoutPageComponent implements OnInit, OnDestroy {
  private pageAttr = inject(PageAttrService);
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  readonly cause = signal<DonationCause | null>(null);
  readonly step = signal(0);
  readonly captchaCode = signal("");
  readonly saving = signal(false);
  readonly paymentStatus = signal("");

  /** Copy of the script.js donationStepHeadings. */
  private readonly donationStepHeadings = [
    {
      prefix: "Choose your",
      emphasis: "seva.",
      description:
        "Select how you would like to participate and choose an illustrative amount.",
    },
    {
      prefix: "Enter your",
      emphasis: "details.",
      description:
        "Share the details needed to prepare your illustrative donation summary.",
    },
    {
      prefix: "Review your",
      emphasis: "donation.",
      description:
        "Review your donation details and illustrative amount before continuing.",
    },
    {
      prefix: "Complete your",
      emphasis: "donation.",
      description:
        "Choose a demo payment method. No payment will be collected or processed.",
    },
  ];

  /** Copy of the script.js citiesByState map (verbatim). */
  private readonly citiesByState: Record<string, string[]> = {
    "Andhra Pradesh": ["Amaravati", "Visakhapatnam", "Vijayawada"],
    "Arunachal Pradesh": ["Itanagar", "Naharlagun"],
    Assam: ["Dispur", "Guwahati", "Dibrugarh"],
    Bihar: ["Patna", "Gaya", "Muzaffarpur"],
    Chhattisgarh: ["Raipur", "Bilaspur", "Durg"],
    Goa: ["Panaji", "Margao", "Vasco da Gama"],
    Gujarat: ["Gandhinagar", "Ahmedabad", "Surat"],
    Haryana: ["Chandigarh", "Gurugram", "Faridabad"],
    "Himachal Pradesh": ["Shimla", "Dharamshala", "Mandi"],
    Jharkhand: ["Ranchi", "Jamshedpur", "Dhanbad"],
    Karnataka: ["Bengaluru", "Mysuru", "Mangaluru"],
    Kerala: ["Thiruvananthapuram", "Kochi", "Kozhikode"],
    "Madhya Pradesh": ["Bhopal", "Indore", "Jabalpur"],
    Maharashtra: ["Mumbai", "Pune", "Nagpur"],
    Manipur: ["Imphal", "Thoubal"],
    Meghalaya: ["Shillong", "Tura"],
    Mizoram: ["Aizawl", "Lunglei"],
    Nagaland: ["Kohima", "Dimapur"],
    Odisha: ["Bhubaneswar", "Cuttack", "Puri"],
    Punjab: ["Chandigarh", "Amritsar", "Ludhiana"],
    Rajasthan: ["Jaipur", "Jodhpur", "Udaipur"],
    Sikkim: ["Gangtok", "Namchi"],
    "Tamil Nadu": ["Chennai", "Coimbatore", "Madurai"],
    Telangana: ["Hyderabad", "Warangal", "Nizamabad"],
    Tripura: ["Agartala", "Udaipur"],
    "Uttar Pradesh": ["Lucknow", "Varanasi", "Kanpur"],
    Uttarakhand: ["Dehradun", "Haridwar", "Rishikesh"],
    "West Bengal": ["Kolkata", "Siliguri", "Howrah"],
    "Andaman and Nicobar Islands": ["Port Blair"],
    Chandigarh: ["Chandigarh"],
    "Dadra and Nagar Haveli and Daman and Diu": ["Daman", "Silvassa"],
    Delhi: ["New Delhi"],
    "Jammu and Kashmir": ["Srinagar", "Jammu"],
    Ladakh: ["Leh", "Kargil"],
    Lakshadweep: ["Kavaratti"],
    Puducherry: ["Puducherry", "Karaikal"],
  };

  readonly states: string[] = Object.keys(this.citiesByState);
  readonly heading = computed(() => this.donationStepHeadings[this.step()]);
  readonly amountOptions = computed<string[]>(() => {
    const suggested = this.cause()?.suggested_amount ?? 0;
    return [1, 2, 5, 10].map((multiplier) =>
      String(suggested * multiplier),
    );
  });

  /* Step 1 */
  sevaType = "One-time";
  amountChoice = "";
  customAmount = "";
  amountText = "";

  /* Step 2 */
  donorName = "";
  donorPhone = "";
  donorEmail = "";
  donationDate = "";
  panNumber = "";
  country = "India";
  state = "";
  city = "";
  otherCity = "";
  landmark = "";
  address = "";
  postalCode = "";
  purpose = "";
  captchaInput = "";
  terms = false;

  /* Step 4 */
  paymentMethod = "";

  ngOnInit(): void {
    this.pageAttr.set("donation-checkout");
    this.captchaCode.set(this.createCaptchaCode());
    const now = new Date();
    this.donationDate = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0"),
    ].join("-");
    const slug = this.route.snapshot.queryParamMap.get("cause");
    if (!slug) {
      this.router.navigate(["/donation"], { replaceUrl: true });
      return;
    }
    this.api.donationCause(slug).subscribe({
      next: (r) => {
        this.cause.set(r.cause);
        document.title = `Select Seva | ${r.cause.name} | DivyaSeva`;
        this.amountChoice = this.amountOptions()[0];
        const user = this.auth.user();
        if (user) {
          this.donorName = user.fullName || "";
          this.donorPhone = user.phone || "";
          this.donorEmail = user.email || "";
        }
      },
      error: () => {
        this.router.navigate(["/donation"], { replaceUrl: true });
      },
    });
  }

  ngOnDestroy(): void {
    this.pageAttr.clear();
  }

  citiesFor(state: string): string[] {
    return this.citiesByState[state] || [];
  }

  /** Amount radio values are strings (safe for ngModel radio compare). */
  amountValue(amount: string): number {
    return Number(amount);
  }

  onStateChange() {
    this.city = "";
    this.otherCity = "";
  }

  private createCaptchaCode(): string {
    const characters = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
    return Array.from(
      { length: 5 },
      () => characters[Math.floor(Math.random() * characters.length)],
    ).join("");
  }

  private formatRupees(amount: number): string {
    return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
  }

  selectedAmountText(): string {
    if (this.amountChoice === "custom") {
      const amount = Number(this.customAmount);
      return this.customAmount && Number.isSafeInteger(amount) && amount >= 1
        ? this.formatRupees(amount)
        : "Enter a valid amount";
    }
    return this.formatRupees(Number(this.amountChoice));
  }

  /** Mirror of the static progress + heading update for each step. */
  setDonationStep(activeIndex: number) {
    this.step.set(activeIndex);
    document.body.classList.toggle(
      "donation-review-active",
      activeIndex === 2,
    );
    document.body.classList.toggle(
      "donation-payment-active",
      activeIndex === 3,
    );
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  proceedToDetails() {
    if (this.amountChoice === "custom") {
      const amount = Number(this.customAmount);
      if (
        !this.customAmount ||
        !Number.isSafeInteger(amount) ||
        amount < 1
      ) {
        this.toast.notifyError("Enter a positive whole-number amount.");
        document
          .getElementById("donation-checkout--donation-custom-amount")
          ?.focus();
        return;
      }
    }
    this.amountText = this.selectedAmountText();
    this.setDonationStep(1);
    setTimeout(() =>
      document
        .getElementById("donation-checkout--donation-devotee-name")
        ?.focus(),
    );
  }

  submitDetails() {
    const name = this.donorName.trim();
    const phone = this.donorPhone.trim();
    const email = this.donorEmail.trim();
    const pan = this.panNumber.trim();
    const city = this.city === "other" ? this.otherCity.trim() : this.city;
    if (!name) return this.toast.notifyError("Enter your name.");
    if (!/^[0-9]{10}$/.test(phone))
      return this.toast.notifyError("Enter a 10-digit mobile number.");
    if (!email) return this.toast.notifyError("Enter your email address.");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
      return this.toast.notifyError("Enter a valid email address.");
    if (!this.donationDate)
      return this.toast.notifyError("Choose a donation date.");
    if (pan && !/^[A-Za-z]{5}[0-9]{4}[A-Za-z]$/.test(pan))
      return this.toast.notifyError("Enter a valid 10-character PAN number.");
    if (!this.state) return this.toast.notifyError("Select a state.");
    if (!city)
      return this.toast.notifyError(
        this.city === "other" ? "Enter your city." : "Select a city.",
      );
    if (!this.landmark.trim())
      return this.toast.notifyError("Enter a landmark.");
    if (!this.address.trim())
      return this.toast.notifyError("Enter your address.");
    if (!/^[0-9]{6}$/.test(this.postalCode.trim()))
      return this.toast.notifyError("Enter a 6-digit postal code.");
    if (
      this.captchaInput.trim().toUpperCase() !== this.captchaCode().toUpperCase()
    )
      return this.toast.notifyError("Enter the captcha code shown above.");
    if (!this.terms)
      return this.toast.notifyError(
        "Please agree to the Terms and Conditions to continue.",
      );
    this.amountText = this.selectedAmountText();
    this.setDonationStep(2);
  }

  saveDonation() {
    const cause = this.cause();
    if (!cause) return;
    if (!this.paymentMethod) {
      this.toast.notifyError("Choose a demo payment method to continue.");
      return;
    }
    if (this.saving()) return;
    this.saving.set(true);
    const amount =
      this.amountChoice === "custom"
        ? Number(this.customAmount)
        : Number(this.amountChoice);
    const body = {
      causeSlug: cause.slug,
      sevaType: this.sevaType,
      amount,
      devoteeName: this.donorName.trim(),
      phone: this.donorPhone.trim(),
      email: this.donorEmail.trim() || undefined,
      donationDate: this.donationDate,
      panNumber: this.panNumber.trim() || undefined,
      country: this.country,
      state: this.state,
      city: this.city === "other" ? this.otherCity.trim() : this.city,
      landmark: this.landmark.trim() || undefined,
      address: this.address.trim() || undefined,
      postalCode: this.postalCode.trim() || undefined,
      purpose: this.purpose.trim() || undefined,
      paymentMethod: this.paymentMethod,
    };
    this.api
      .createDonation(body)
      .subscribe({
        next: (response) => {
          this.paymentStatus.set(
            `This demo does not move money. Your donation intention ${response.referenceNo} was recorded.`,
          );
          this.toast.notify("Donation intention saved.");
        },
        error: (error) => {
          this.saving.set(false);
          this.toast.notifyApiError(error);
        },
      });
  }
}
