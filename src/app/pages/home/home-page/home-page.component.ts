import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject, signal } from "@angular/core";
import { ApiService } from "../../../core/api.service";
import { ToastService } from "../../../core/toast.service";
import { PageAttrService } from "../../../shared/page-attr.service";
import type { Faq, Offering, Panchang, Puja } from "../../../core/models";

/** One "Tithi / Nakshatra / Sunrise / …" slot of the Panchang card. */
interface PanchangFact {
  symbol: string;
  label: string;
  key: "tithi" | "nakshatra" | "sunrise" | "sunset" | "muhurat";
}

/**
 * index.html — the home page. All dynamic content (popular pujas,
 * offerings carousel, Panchang, FAQs) comes from GET /api/home, with
 * GET /api/panchang?city= refetches when the city select changes.
 */
@Component({
  selector: "app-home-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./home-page.component.html",
  styleUrl: "./home-page.component.scss",
})
export class HomePageComponent implements OnInit, OnDestroy {
  private pageAttr = inject(PageAttrService);
  private api = inject(ApiService);
  private toast = inject(ToastService);

  private static readonly PAGE_NAME = "home";

  readonly popularPujas = signal<Puja[]>([]);
  readonly offers = signal<Offering[]>([]);
  readonly offerStatus = signal("");
  readonly faqs = signal<Faq[]>([]);
  readonly panchang = signal<Panchang | null>(null);

  readonly cities = ["New Delhi", "Varanasi", "Mumbai", "Bengaluru", "Chennai"];
  readonly panchangFacts: PanchangFact[] = [
    { symbol: "☼", label: "Tithi", key: "tithi" },
    { symbol: "☆", label: "Nakshatra", key: "nakshatra" },
    { symbol: "☀", label: "Sunrise", key: "sunrise" },
    { symbol: "☼", label: "Sunset", key: "sunset" },
    { symbol: "卐", label: "Shubh Muhurat", key: "muhurat" },
  ];
  city = "New Delhi";

  readonly panchangDate = new Date().toLocaleDateString("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  constructor() {
    document.body.setAttribute("data-page", HomePageComponent.PAGE_NAME);
  }

  ngOnInit(): void {
    this.pageAttr.set("home");
    this.api.home().subscribe({
      next: (data) => {
        this.popularPujas.set(data.popularPujas);
        this.offers.set(data.offerings);
        this.faqs.set(data.faqs);
        this.panchang.set(data.panchang);
      },
      error: (error) => this.toast.notifyApiError(error),
    });
  }

  ngOnDestroy(): void {
    if (document.body.getAttribute("data-page") === HomePageComponent.PAGE_NAME) {
      document.body.removeAttribute("data-page");
    }
  }

  onCityChange(city: string) {
    this.city = city;
    this.api.panchang(city).subscribe({
      next: (r) => this.panchang.set(r.panchang),
      error: (error) => this.toast.notifyApiError(error),
    });
  }

  factValue(key: PanchangFact["key"]): string {
    return this.panchang()?.[key] || "—";
  }

  /** Simple array rotation, mirroring the static offer navigation. */
  rotateOffers(direction: "previous" | "next") {
    const list = [...this.offers()];
    if (list.length < 2) return;
    if (direction === "next") list.push(list.shift()!);
    else list.unshift(list.pop()!);
    this.offers.set(list);
    this.offerStatus.set(`${list[0].name} is now first.`);
  }

  /** The API stores the full summary markup in `question`; keep the text. */
  faqLabel(question: string): string {
    return question
      .replace(/<[^>]*>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/^\d+\.\s*/, "");
  }
}
