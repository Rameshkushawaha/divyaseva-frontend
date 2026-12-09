import { ChangeDetectionStrategy, Component, ElementRef, OnDestroy, OnInit, ViewChild, computed, inject, signal } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { ApiService } from "../../../core/api.service";
import { PageAttrService } from "../../../shared/page-attr.service";
import type { Offering, Puja, Temple } from "../../../core/models";

/** One flattened search hit rendered as an article.search-result. */
interface SearchItem {
  type: "Pujas" | "Offerings" | "Temples";
  key: string;
  name: string;
  description: string;
  image: string;
  fallback: string | null;
  link: string[];
  queryParams: Record<string, string> | null;
  fragment?: string;
  action: string;
}

/**
 * search.html — universal search across pujas, offerings and temples.
 * Every keystroke re-queries GET /api/search?q=; the category tabs
 * filter the returned groups client-side, like the static script.js.
 */
@Component({
  selector: "app-search-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./search-page.component.html",
  styleUrl: "./search-page.component.scss",
})
export class SearchPageComponent implements OnInit, OnDestroy {
  private pageAttr = inject(PageAttrService);
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  private static readonly PAGE_NAME = "search";

  @ViewChild("searchInput") private searchInput?: ElementRef<HTMLInputElement>;

  readonly tabs = [
    { value: "All", label: "All results" },
    { value: "Pujas", label: "Pujas" },
    { value: "Offerings", label: "Offerings" },
    { value: "Temples", label: "Temples" },
  ];
  readonly trendingTerms = [
    { term: "Shiva", label: "Shiva" },
    { term: "prosperity", label: "Prosperity" },
    { term: "Varanasi", label: "Varanasi" },
    { term: "flowers", label: "Flowers" },
  ];

  readonly pujas = signal<Puja[]>([]);
  readonly offerings = signal<Offering[]>([]);
  readonly temples = signal<Temple[]>([]);

  query = "";
  activeTab = "All";

  private searchSeq = 0;

  readonly results = computed<SearchItem[]>(() => {
    const items: SearchItem[] = [];
    for (const puja of this.pujas()) {
      items.push({
        type: "Pujas",
        key: `puja-${puja.slug}`,
        name: puja.name,
        description: puja.description,
        image: puja.image,
        fallback: null,
        link: ["/puja-details"],
        queryParams: { puja: puja.slug },
        action: "View puja details",
      });
    }
    for (const offering of this.offerings()) {
      items.push({
        type: "Offerings",
        key: `offering-${offering.slug}`,
        name: offering.name,
        description: offering.description,
        image: offering.image,
        fallback: null,
        link: ["/chadhava"],
        queryParams: null,
        fragment: "chadhava--chadhava-listings",
        action: "Explore offering",
      });
    }
    for (const temple of this.temples()) {
      items.push({
        type: "Temples",
        key: `temple-${temple.slug}`,
        name: temple.name,
        description: temple.description,
        image: temple.image,
        fallback: temple.image_fallback ?? null,
        link: ["/temples"],
        queryParams: { temple: temple.slug },
        action: "Discover temple",
      });
    }
    return items;
  });

  readonly visibleResults = computed<SearchItem[]>(() => {
    const tab = this.activeTab;
    return tab === "All"
      ? this.results()
      : this.results().filter((item) => item.type === tab);
  });

  readonly total = computed(() => this.results().length);

  readonly countLine = computed(() => {
    const visible = this.visibleResults().length;
    const q = this.query.trim();
    return q
      ? `${visible} result${visible === 1 ? "" : "s"} for “${q}”`
      : `Explore ${visible} curated discoveries`;
  });

  constructor() {
    document.body.setAttribute("data-page", SearchPageComponent.PAGE_NAME);
  }

  ngOnInit(): void {
    this.pageAttr.set("search");
    this.query = this.route.snapshot.queryParamMap.get("q") || "";
    this.runSearch();
  }

  ngOnDestroy(): void {
    if (document.body.getAttribute("data-page") === SearchPageComponent.PAGE_NAME) {
      document.body.removeAttribute("data-page");
    }
  }

  onQueryChange(query: string) {
    this.query = query;
    this.runSearch();
  }

  runSearch() {
    const seq = ++this.searchSeq;
    this.api.search(this.query.trim()).subscribe({
      next: (r) => {
        if (seq !== this.searchSeq) return;
        this.pujas.set(r.pujas);
        this.offerings.set(r.offerings);
        this.temples.set(r.temples);
      },
      error: () => {
        if (seq !== this.searchSeq) return;
        this.pujas.set([]);
        this.offerings.set([]);
        this.temples.set([]);
      },
    });
  }

  setTab(tab: string) {
    this.activeTab = tab;
  }

  setTerm(term: string) {
    this.query = term;
    this.runSearch();
    this.searchInput?.nativeElement.focus();
  }

  /** Keep the ?q= query param in sync on submit (static used replaceState). */
  onSubmit() {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { q: this.query.trim() || null },
      queryParamsHandling: "merge",
      replaceUrl: true,
    });
  }

  imageFallback(event: Event) {
    const img = event.target as HTMLImageElement;
    const fallback = img.getAttribute("data-fallback");
    if (fallback) img.src = fallback;
  }
}
