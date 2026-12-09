import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import { ApiService } from "../../../core/api.service";
import { ToastService } from "../../../core/toast.service";
import { PageAttrService } from "../../../shared/page-attr.service";
import type { Faq, SampleReview, Temple } from "../../../core/models";

/**
 * temples.html — temple directory with region filters, live search,
 * detail dialog, etiquette note, sample reviews and FAQs. All content
 * now comes from the PostgreSQL-backed API.
 */
@Component({
  selector: "app-temples-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./temples-page.component.html",
  styleUrl: "./temples-page.component.scss",
})
export class TemplesPageComponent implements OnInit {
  private pageAttr = inject(PageAttrService);
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private toast = inject(ToastService);

  readonly regions = [
    { value: "All", label: "All regions" },
    { value: "North", label: "North" },
    { value: "West", label: "West" },
    { value: "South", label: "South" },
    { value: "East", label: "East" },
  ];

  readonly temples = signal<Temple[]>([]);
  readonly total = signal(0);
  readonly loading = signal(true);
  readonly reviews = signal<SampleReview[]>([]);
  readonly faqs = signal<Faq[]>([]);
  readonly selectedTemple = signal<Temple | null>(null);
  readonly modalOpen = signal(false);

  regionFilter = "All";
  searchQuery = "";

  ngOnInit(): void {
    this.pageAttr.set("temples");
    this.loadTemples();
    this.api.reviews("temples").subscribe({
      next: (r) => this.reviews.set(r.reviews),
      error: () => {},
    });
    this.api.faqs("temples").subscribe({
      next: (r) => this.faqs.set(r.faqs),
      error: () => {},
    });
    // Deep link: /temples?temple=kashi opens the detail dialog directly.
    const slug = this.route.snapshot.queryParamMap.get("temple");
    if (slug) {
      this.api.temple(slug).subscribe({
        next: (r) => {
          this.selectedTemple.set(r.temple);
          this.modalOpen.set(true);
        },
        error: () => {},
      });
    }
  }

  loadTemples() {
    this.loading.set(true);
    this.api.temples(this.regionFilter, this.searchQuery).subscribe({
      next: (r) => {
        this.temples.set(r.temples);
        this.total.set(r.total);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.notifyError("Could not load temples. Please try again.");
      },
    });
  }

  setRegion(region: string) {
    this.regionFilter = region;
    this.loadTemples();
  }

  openTemple(temple: Temple) {
    this.selectedTemple.set(temple);
    this.modalOpen.set(true);
  }

  closeTemple(event: Event) {
    if (event.target === event.currentTarget) this.modalOpen.set(false);
  }

  imageFallback(event: Event) {
    const img = event.target as HTMLImageElement;
    const fallback = img.getAttribute("data-fallback");
    if (fallback) img.src = fallback;
  }

  avatarName(index: number): string {
    return ["one", "two", "three", "four", "five", "six"][index % 6];
  }

  initials(name: string): string {
    return name
      .split(/\s+/)
      .map((part) => part[0] || "")
      .join("")
      .toUpperCase()
      .slice(0, 2);
  }
}
