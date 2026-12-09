import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import { AdminService } from "../../../../core/admin.service";
import { ToastService } from "../../../../core/toast.service";
import type { AdminTemple, OrgTempleDetail } from "../../../../core/models";
import { PrettyDatePipe, RupeesPipe } from "../../../../shared/pipes/pipes";

/** One editable row of the "Submit KYC" repeater (minimum of one row). */
interface KycRowInput {
  docType: string;
  docNumber: string;
  fileUrl: string;
}

/**
 * /org-admin/temples/:id — "Temple Management": header with onboarding
 * state, the go-live checklist, profile editing, KYC submission, payment
 * accounts and the temple's staff roster (read-only here).
 */
@Component({
  selector: "app-org-temple-detail-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./org-temple-detail-page.component.html",
  styleUrl: "./org-temple-detail-page.component.scss",
})
export class OrgTempleDetailPageComponent implements OnInit {
  private admin = inject(AdminService);
  private toast = inject(ToastService);
  private route = inject(ActivatedRoute);

  readonly id = this.route.snapshot.paramMap.get("id") ?? "";
  readonly detail = signal<OrgTempleDetail | null>(null);
  readonly temple = computed<AdminTemple | null>(() => this.detail()?.temple ?? null);
  readonly goLive = computed(() => this.detail()?.goLive ?? null);
  readonly loading = signal(true);
  readonly busy = signal(false);

  readonly regions = ["North", "West", "South", "East"];
  readonly stepNames = ["draft", "profile", "kyc_pending", "kyc_approved", "payment_pending", "ready", "live"];
  readonly docTypes = [
    "trust_deed",
    "registration_certificate",
    "pan_card",
    "address_proof",
    "id_proof",
    "bank_proof",
    "other",
  ];
  readonly payMethods: ("upi_qr" | "gateway" | "bank_transfer")[] = ["upi_qr", "gateway", "bank_transfer"];
  readonly payProviders = ["none", "razorpay", "paytm", "phonepe", "cashfree", "other"];

  profile = {
    name: "",
    slug: "",
    city: "",
    state: "",
    region: "North",
    deity: "",
    image: "",
    description: "",
    detail: "",
  };

  kycRows = signal<KycRowInput[]>([{ docType: "trust_deed", docNumber: "", fileUrl: "" }]);

  payment = {
    method: "upi_qr" as "upi_qr" | "gateway" | "bank_transfer",
    provider: "none",
    upiVpa: "",
    qrImageUrl: "",
    accountHolder: "",
    accountNumberMasked: "",
    ifscMasked: "",
  };

  private readonly rupeesPipe = new RupeesPipe();
  private readonly prettyDate = new PrettyDatePipe();

  date(value: string | null | undefined): string {
    return this.prettyDate.transform(value);
  }

  titleCase(value: string | null | undefined): string {
    if (!value) return "—";
    return value.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
  }

  stepLabel(step: number): string {
    return this.stepNames[step] ?? `step ${step}`;
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    if (!this.id) {
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    this.admin.orgTemple(this.id).subscribe({
      next: (detail) => {
        this.detail.set(detail);
        this.prefillProfile(detail.temple);
        this.loading.set(false);
      },
      error: (error) => {
        this.toast.notifyApiError(error);
        this.loading.set(false);
      },
    });
  }

  saveProfile(): void {
    const temple = this.temple();
    if (!temple || this.busy()) return;
    const p = this.profile;
    if (!p.name.trim() || !p.slug.trim() || !p.city.trim() || !p.state.trim() || !p.deity.trim()) {
      this.toast.notifyError("Name, slug, city, state and deity are required.");
      return;
    }
    this.busy.set(true);
    this.admin
      .updateTemple(temple.id, {
        name: p.name.trim(),
        slug: p.slug.trim(),
        city: p.city.trim(),
        state: p.state.trim(),
        region: p.region,
        deity: p.deity.trim(),
        image: p.image.trim(),
        description: p.description.trim(),
        detail: p.detail.trim(),
      })
      .subscribe({
        next: () => {
          this.busy.set(false);
          this.toast.notify("Temple profile updated.");
          this.load();
        },
        error: (error) => {
          this.busy.set(false);
          this.toast.notifyApiError(error);
        },
      });
  }

  addKycRow(): void {
    this.kycRows.update((rows) => [...rows, { docType: "other", docNumber: "", fileUrl: "" }]);
  }

  removeKycRow(index: number): void {
    if (this.kycRows().length <= 1) return;
    this.kycRows.update((rows) => rows.filter((_, i) => i !== index));
  }

  submitKyc(): void {
    const temple = this.temple();
    if (!temple || this.busy()) return;
    const documents = this.kycRows().map((row) => ({
      docType: row.docType,
      docNumber: row.docNumber.trim() || undefined,
      fileUrl: row.fileUrl.trim(),
    }));
    if (documents.some((doc) => !doc.fileUrl)) {
      this.toast.notifyError("Every KYC row needs a document type and a file URL.");
      return;
    }
    this.busy.set(true);
    this.admin.submitKyc(temple.id, documents).subscribe({
      next: () => {
        this.busy.set(false);
        this.toast.notify("KYC submitted for review.");
        this.load();
      },
      error: (error) => {
        this.busy.set(false);
        this.toast.notifyApiError(error);
      },
    });
  }

  savePaymentAccount(): void {
    const temple = this.temple();
    if (!temple || this.busy()) return;
    const p = this.payment;
    if (p.method === "upi_qr" && !p.upiVpa.trim()) {
      this.toast.notifyError("A UPI ID is required for UPI QR accounts.");
      return;
    }
    if (p.method === "bank_transfer" && (!p.accountHolder.trim() || !p.accountNumberMasked.trim())) {
      this.toast.notifyError("Account holder and masked account number are required for bank transfers.");
      return;
    }
    this.busy.set(true);
    this.admin
      .createPaymentAccount({
        templeId: temple.id,
        method: p.method,
        provider: p.provider === "none" ? "" : p.provider,
        upiVpa: p.upiVpa.trim() || undefined,
        qrImageUrl: p.qrImageUrl.trim() || undefined,
        accountHolder: p.accountHolder.trim() || undefined,
        accountNumberMasked: p.accountNumberMasked.trim() || undefined,
        ifscMasked: p.ifscMasked.trim() || undefined,
      })
      .subscribe({
        next: () => {
          this.busy.set(false);
          this.toast.notify("Submitted for super admin verification.");
          this.resetPaymentForm();
          this.load();
        },
        error: (error) => {
          this.busy.set(false);
          this.toast.notifyApiError(error);
        },
      });
  }

  private prefillProfile(temple: AdminTemple): void {
    this.profile = {
      name: temple.name,
      slug: temple.slug,
      city: temple.city,
      state: temple.state,
      region: temple.region || "North",
      deity: temple.deity,
      image: temple.image,
      description: temple.description,
      detail: temple.detail ?? "",
    };
  }

  private resetPaymentForm(): void {
    this.payment = {
      method: "upi_qr",
      provider: "none",
      upiVpa: "",
      qrImageUrl: "",
      accountHolder: "",
      accountNumberMasked: "",
      ifscMasked: "",
    };
  }
}
