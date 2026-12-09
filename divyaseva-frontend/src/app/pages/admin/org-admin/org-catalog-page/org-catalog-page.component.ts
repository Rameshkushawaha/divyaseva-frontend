import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from "@angular/core";
import { Observable, forkJoin } from "rxjs";
import { AdminService } from "../../../../core/admin.service";
import { ToastService } from "../../../../core/toast.service";
import type { AdminCampaign, AdminCause, AdminPuja, AdminTemple } from "../../../../core/models";
import { PrettyDatePipe, RupeesPipe } from "../../../../shared/pipes/pipes";

type CatalogTab = "pujas" | "campaigns" | "causes";
type CatalogItem = AdminPuja | AdminCampaign | AdminCause;

interface PujaForm {
  templeId: string; slug: string; name: string; category: string; deity: string;
  price: number | null; duration: string; image: string; templeName: string;
  description: string; fullDescription: string; isPopular: boolean;
}

interface CampaignForm {
  templeId: string; slug: string; name: string; label: string; eventDate: string;
  eventDateLabel: string; deity: string; type: string; occasion: string;
  location: string; amount: number | null; image: string; altText: string; description: string;
}

interface CauseForm {
  templeId: string; slug: string; name: string; category: string; intention: string;
  suggestedAmount: number | null; image: string; altText: string; description: string; detail: string;
}

/**
 * /org-admin/catalog — "Catalog Management": pujas, chadhava campaigns
 * and donation causes of the organization. Add/edit via the toggle form
 * above each table; activate/deactivate and delete act immediately.
 */
@Component({
  selector: "app-org-catalog-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./org-catalog-page.component.html",
  styleUrl: "./org-catalog-page.component.scss",
})
export class OrgCatalogPageComponent implements OnInit {
  private admin = inject(AdminService);
  private toast = inject(ToastService);

  readonly tab = signal<CatalogTab>("pujas");
  readonly pujas = signal<AdminPuja[]>([]);
  readonly campaigns = signal<AdminCampaign[]>([]);
  readonly causes = signal<AdminCause[]>([]);
  readonly temples = signal<AdminTemple[]>([]);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly showForm = signal(false);
  readonly editingId = signal<string | null>(null);
  readonly editing = computed(() => this.editingId() !== null);
  readonly slugTouched = signal(false);

  readonly pujaCategories = ["Wellbeing", "Prosperity", "Protection", "Beginnings"];
  readonly campaignCategories = ["ritual", "seva", "festival"];

  pujaForm = this.blankPuja();
  campaignForm = this.blankCampaign();
  causeForm = this.blankCause();
  campaignCats: Record<string, boolean> = { ritual: false, seva: false, festival: false };

  private readonly rupeesPipe = new RupeesPipe();
  private readonly prettyDate = new PrettyDatePipe();

  money(amount: number | null | undefined): string {
    return this.rupeesPipe.transform(amount);
  }

  date(value: string | null | undefined): string {
    return this.prettyDate.transform(value);
  }

  titleCase(value: string): string {
    return value.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
  }

  templeNameById(templeId: string | null | undefined): string {
    if (!templeId) return "—";
    const match = this.temples().find((temple) => temple.id === templeId);
    return match ? match.name : "—";
  }

  categoriesOf(campaign: AdminCampaign): string {
    return campaign.categories.length ? campaign.categories.map((c) => this.titleCase(c)).join(", ") : "—";
  }

  ngOnInit(): void {
    this.load();
  }

  load(soft = false): void {
    if (!soft) this.loading.set(true);
    forkJoin({
      pujas: this.admin.orgPujas(),
      campaigns: this.admin.orgCampaigns(),
      causes: this.admin.orgCauses(),
      temples: this.admin.orgTemples(),
    }).subscribe({
      next: (data) => {
        this.pujas.set(data.pujas.pujas);
        this.campaigns.set(data.campaigns.campaigns);
        this.causes.set(data.causes.causes);
        this.temples.set(data.temples.temples);
        this.loading.set(false);
      },
      error: (error) => {
        this.toast.notifyApiError(error);
        this.loading.set(false);
      },
    });
  }

  setTab(tab: CatalogTab): void {
    this.tab.set(tab);
    this.closeForm();
  }

  /* ------------------------- form open / close ------------------------- */

  startAdd(): void {
    const tab = this.tab();
    if (tab === "pujas") this.pujaForm = this.blankPuja();
    else if (tab === "campaigns") {
      this.campaignForm = this.blankCampaign();
      this.campaignCats = { ritual: false, seva: false, festival: false };
    } else this.causeForm = this.blankCause();
    this.editingId.set(null);
    this.slugTouched.set(false);
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.editingId.set(null);
  }

  editPuja(puja: AdminPuja): void {
    this.pujaForm = {
      templeId: puja.templeId ?? "", slug: puja.slug, name: puja.name, category: puja.category,
      deity: puja.deity, price: puja.price, duration: puja.duration, image: puja.image,
      templeName: puja.temple_name, description: puja.description,
      fullDescription: puja.full_description ?? "", isPopular: puja.popular_category !== null,
    };
    this.editingId.set(puja.id);
    this.slugTouched.set(true);
    this.showForm.set(true);
  }

  editCampaign(campaign: AdminCampaign): void {
    this.campaignForm = {
      templeId: campaign.templeId, slug: campaign.slug, name: campaign.name, label: campaign.label,
      eventDate: campaign.event_date ? campaign.event_date.slice(0, 10) : "",
      eventDateLabel: campaign.event_date_label ?? "", deity: campaign.deity ?? "",
      type: campaign.type ?? "", occasion: campaign.occasion ?? "", location: campaign.location ?? "",
      amount: campaign.amount, image: campaign.image, altText: campaign.alt_text ?? "",
      description: campaign.description,
    };
    this.campaignCats = {
      ritual: campaign.categories.includes("ritual"),
      seva: campaign.categories.includes("seva"),
      festival: campaign.categories.includes("festival"),
    };
    this.editingId.set(campaign.id);
    this.slugTouched.set(true);
    this.showForm.set(true);
  }

  editCause(cause: AdminCause): void {
    this.causeForm = {
      templeId: cause.templeId, slug: cause.slug, name: cause.name, category: cause.category,
      intention: cause.intention, suggestedAmount: cause.suggested_amount, image: cause.image,
      altText: cause.alt_text ?? "", description: cause.description, detail: cause.detail ?? "",
    };
    this.editingId.set(cause.id);
    this.slugTouched.set(true);
    this.showForm.set(true);
  }

  /** Auto-suggest the slug from the name (add mode only, until edited). */
  onNameInput(): void {
    if (this.editing() || this.slugTouched()) return;
    const tab = this.tab();
    if (tab === "pujas") this.pujaForm.slug = this.slugify(this.pujaForm.name);
    else if (tab === "campaigns") this.campaignForm.slug = this.slugify(this.campaignForm.name);
    else this.causeForm.slug = this.slugify(this.causeForm.name);
  }

  /* ------------------------------ save -------------------------------- */

  save(): void {
    if (this.tab() === "pujas") this.savePuja();
    else if (this.tab() === "campaigns") this.saveCampaign();
    else this.saveCause();
  }

  private savePuja(): void {
    const f = this.pujaForm;
    if (!f.templeId || !f.name.trim() || !f.slug.trim() || !(Number(f.price) > 0)) {
      this.toast.notifyError("Temple, name, slug and a price above zero are required.");
      return;
    }
    const payload = {
      templeId: f.templeId, slug: this.slugify(f.slug), name: f.name.trim(), category: f.category,
      deity: f.deity.trim(), price: Number(f.price), duration: f.duration.trim(), image: f.image.trim(),
      templeName: f.templeName.trim(), description: f.description.trim(),
      fullDescription: f.fullDescription.trim(), isPopular: f.isPopular,
    } as Partial<AdminPuja> & { templeId: string; name: string; slug: string; price: number };
    const editingId = this.editingId();
    this.run(
      editingId ? this.admin.updatePuja(editingId, payload) : this.admin.createPuja(payload),
      editingId ? "Puja updated." : "Puja created.",
    );
  }

  private saveCampaign(): void {
    const f = this.campaignForm;
    if (!f.templeId || !f.name.trim() || !f.slug.trim() || !f.label.trim() || !(Number(f.amount) > 0)) {
      this.toast.notifyError("Temple, name, slug, label and an amount above zero are required.");
      return;
    }
    const payload = {
      templeId: f.templeId, slug: this.slugify(f.slug), name: f.name.trim(), label: f.label.trim(),
      eventDate: f.eventDate || null, eventDateLabel: f.eventDateLabel.trim() || null,
      deity: f.deity.trim() || null, type: f.type.trim() || null, occasion: f.occasion.trim() || null,
      location: f.location.trim() || null, amount: Number(f.amount), image: f.image.trim(),
      altText: f.altText.trim() || null, description: f.description.trim(),
      categories: this.campaignCategories.filter((key) => this.campaignCats[key]),
    } as Partial<AdminCampaign> & { templeId: string; name: string; slug: string; label: string; amount: number };
    const editingId = this.editingId();
    this.run(
      editingId ? this.admin.updateCampaign(editingId, payload) : this.admin.createCampaign(payload),
      editingId ? "Campaign updated." : "Campaign created.",
    );
  }

  private saveCause(): void {
    const f = this.causeForm;
    if (!f.templeId || !f.name.trim() || !f.slug.trim() || !f.intention.trim() || !(Number(f.suggestedAmount) > 0)) {
      this.toast.notifyError("Temple, name, slug, intention and a suggested amount above zero are required.");
      return;
    }
    const payload = {
      templeId: f.templeId, slug: this.slugify(f.slug), name: f.name.trim(), category: f.category.trim(),
      intention: f.intention.trim(), suggestedAmount: Number(f.suggestedAmount), image: f.image.trim(),
      altText: f.altText.trim() || null, description: f.description.trim(), detail: f.detail.trim() || null,
    } as Partial<AdminCause> & { templeId: string; name: string; slug: string; intention: string; suggestedAmount: number };
    const editingId = this.editingId();
    this.run(
      editingId ? this.admin.updateCause(editingId, payload) : this.admin.createCause(payload),
      editingId ? "Cause updated." : "Cause created.",
    );
  }

  /* ------------------------- toggle / delete --------------------------- */

  /** One mutation runner: busy gating, success toast, soft table refresh. */
  private run(request: Observable<unknown>, success: string): void {
    this.busy.set(true);
    request.subscribe({
      next: () => {
        this.busy.set(false);
        this.toast.notify(success);
        this.load(true);
      },
      error: (error) => {
        this.busy.set(false);
        this.toast.notifyApiError(error);
      },
    });
  }

  private kindLabel(): string {
    return this.tab() === "pujas" ? "Puja" : this.tab() === "campaigns" ? "Campaign" : "Cause";
  }

  toggleActive(item: CatalogItem): void {
    if (this.busy()) return;
    const request$ =
      this.tab() === "pujas"
        ? this.admin.updatePuja(item.id, { isActive: !item.isActive })
        : this.tab() === "campaigns"
          ? this.admin.updateCampaign(item.id, { isActive: !item.isActive })
          : this.admin.updateCause(item.id, { isActive: !item.isActive });
    this.run(request$, `${this.kindLabel()} "${item.name}" ${item.isActive ? "deactivated" : "activated"}.`);
  }

  remove(item: CatalogItem): void {
    if (this.busy() || !confirm(`Delete ${this.kindLabel().toLowerCase()} "${item.name}"? This cannot be undone.`)) return;
    const request$ =
      this.tab() === "pujas"
        ? this.admin.deletePuja(item.id)
        : this.tab() === "campaigns"
          ? this.admin.deleteCampaign(item.id)
          : this.admin.deleteCause(item.id);
    if (this.editingId() === item.id) this.closeForm();
    this.run(request$, `${this.kindLabel()} "${item.name}" deleted.`);
  }

  /* ------------------------------ blanks ------------------------------- */

  private blankPuja(): PujaForm {
    return { templeId: "", slug: "", name: "", category: "Wellbeing", deity: "", price: null, duration: "", image: "", templeName: "", description: "", fullDescription: "", isPopular: false };
  }

  private blankCampaign(): CampaignForm {
    return { templeId: "", slug: "", name: "", label: "", eventDate: "", eventDateLabel: "", deity: "", type: "", occasion: "", location: "", amount: null, image: "", altText: "", description: "" };
  }

  private blankCause(): CauseForm {
    return { templeId: "", slug: "", name: "", category: "", intention: "", suggestedAmount: null, image: "", altText: "", description: "", detail: "" };
  }

  private slugify(value: string): string {
    return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  }
}
