import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject, signal } from "@angular/core";
import { ApiService } from "../../../core/api.service";
import { PageAttrService } from "../../../shared/page-attr.service";
import type { GyanArticle } from "../../../core/models";

/**
 * gyan.html — spiritual knowledge articles with topic filters and a
 * live search box (GET /api/gyan-articles?category=&q=), plus the
 * static spotlight, quick-links and knowledge-banner sections.
 */
@Component({
  selector: "app-gyan-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./gyan-page.component.html",
  styleUrl: "./gyan-page.component.scss",
})
export class GyanPageComponent implements OnInit, OnDestroy {
  private pageAttr = inject(PageAttrService);
  private api = inject(ApiService);

  private static readonly PAGE_NAME = "gyan";

  readonly filters = [
    { value: "all", label: "All" },
    { value: "mantras", label: "Mantras" },
    { value: "aarti", label: "Aartis" },
    { value: "chalisa", label: "Chalisa" },
    { value: "stotra", label: "Stotra" },
    { value: "festivals", label: "Festivals" },
    { value: "temples", label: "Temples" },
    { value: "mythology", label: "Mythology" },
  ];

  readonly articles = signal<GyanArticle[]>([]);

  category = "all";
  query = "";

  private searchSeq = 0;

  constructor() {
    document.body.setAttribute("data-page", GyanPageComponent.PAGE_NAME);
  }

  ngOnInit(): void {
    this.pageAttr.set("gyan");
    this.loadArticles();
  }

  ngOnDestroy(): void {
    if (document.body.getAttribute("data-page") === GyanPageComponent.PAGE_NAME) {
      document.body.removeAttribute("data-page");
    }
  }

  setCategory(category: string) {
    this.category = category;
    this.loadArticles();
  }

  onQueryChange(query: string) {
    this.query = query;
    this.loadArticles();
  }

  loadArticles() {
    const seq = ++this.searchSeq;
    const category = this.category === "all" ? undefined : this.category;
    const q = this.query.trim() || undefined;
    this.api.gyanArticles(category, q).subscribe({
      next: (r) => {
        if (seq !== this.searchSeq) return;
        this.articles.set(r.articles);
      },
      error: () => {
        if (seq !== this.searchSeq) return;
        this.articles.set([]);
      },
    });
  }

  /** The submit button scrolls to the article grid like script.js did. */
  onSearchSubmit() {
    document
      .getElementById("gyan--gyan-articles")
      ?.scrollIntoView({ behavior: "smooth" });
  }

  /** "aarti" renders as the plural chip label used by the static page. */
  categoryLabel(category: string): string {
    const label = category === "aarti" ? "aartis" : category;
    return label.charAt(0).toUpperCase() + label.slice(1);
  }
}
