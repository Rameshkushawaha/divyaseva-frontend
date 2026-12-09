import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from "@angular/core";
import { ApiService } from "../../../core/api.service";
import { ToastService } from "../../../core/toast.service";
import { PageAttrService } from "../../../shared/page-attr.service";
import type { Faq, Puja, SampleReview } from "../../../core/models";

/** Sample reviews rendered on the static puja.html (fallback + default). */
const STATIC_PUJA_REVIEWS: SampleReview[] = [
  {
    author_name: "Priya Sharma",
    author_city: "Delhi",
    rating: 5,
    comment:
      "“The Rudrabhishek pooja was performed beautifully and I received the video on time. The prasad was also delivered safely. A truly divine experience!”",
  },
  {
    author_name: "Amit Verma",
    author_city: "Mumbai",
    rating: 5,
    comment:
      "“Very authentic and well-organized pooja service. The sankalp was done with proper Vedic rituals and the whole process was very smooth.”",
  },
  {
    author_name: "Neha Rathi",
    author_city: "Bengaluru",
    rating: 5,
    comment:
      "“I offered chadhava at Tirupati through DivyaSeva and it felt so blessed. The video and prasad made me feel truly connected to the temple.”",
  },
];

/**
 * puja.html — online puja catalogue. Category chips + live search hit
 * GET /api/pujas?category=&q=; cards, reviews and FAQ keep the static
 * markup and copy.
 */
@Component({
  selector: "app-puja-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./puja-page.component.html",
  styleUrl: "./puja-page.component.scss",
})
export class PujaPageComponent implements OnInit {
  private pageAttr = inject(PageAttrService);
  private api = inject(ApiService);
  private toast = inject(ToastService);

  /** Chip values match the puja categories stored in PostgreSQL. */
  readonly categories = [
    { value: "All", label: "All pujas" },
    { value: "Wellbeing", label: "Wellbeing" },
    { value: "Prosperity", label: "Prosperity" },
    { value: "Protection", label: "Protection" },
    { value: "Beginnings", label: "New beginnings" },
  ];

  readonly pujas = signal<Puja[]>([]);
  readonly total = signal(0);
  readonly loading = signal(true);
  readonly reviews = signal<SampleReview[]>(STATIC_PUJA_REVIEWS);
  readonly faqs = signal<Faq[]>([]);

  category = "All";
  query = "";

  ngOnInit(): void {
    this.pageAttr.set("puja");
    this.loadPujas();
    // Sample reviews & FAQs for this page (static page sections). The
    // API result replaces the static fallback when rows are seeded.
    this.api.reviews("puja").subscribe({
      next: (r) => {
        if (r.reviews.length) this.reviews.set(r.reviews);
      },
      error: () => {},
    });
    this.api.faqs("puja").subscribe({
      next: (r) => this.faqs.set(r.faqs),
      error: () => {},
    });
  }

  loadPujas() {
    this.loading.set(true);
    const q = this.query.trim();
    this.api.pujas(this.category, q || undefined).subscribe({
      next: (r) => {
        this.pujas.set(r.pujas);
        this.total.set(r.total);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.notifyError("Could not load pujas. Please try again.");
      },
    });
  }

  setCategory(value: string) {
    this.category = value;
    this.loadPujas();
  }

  resetFilters() {
    this.category = "All";
    this.query = "";
    this.loadPujas();
  }

  /** The API seed stores FAQ questions with summary markup — strip it. */
  faqText(question: string): string {
    return question
      .replace(/<[^>]*>/g, " ")
      .replace(/^\s*\d+\.\s*/, "")
      .replace(/\s+/g, " ")
      .trim();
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
