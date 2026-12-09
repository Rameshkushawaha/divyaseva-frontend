import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject, signal } from "@angular/core";
import { ApiService } from "../../../core/api.service";
import { LanguageService } from "../../../core/language.service";
import { ToastService } from "../../../core/toast.service";
import { PageAttrService } from "../../../shared/page-attr.service";
import type { Faq, SampleReview, ZodiacSign } from "../../../core/models";

/**
 * rashifal.html — daily zodiac readings from GET /api/rashifal, with
 * the hero date, sample reader reviews and FAQs. The hero date follows
 * the current UI language, like the static language toggle did.
 */
@Component({
  selector: "app-rashifal-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./rashifal-page.component.html",
  styleUrl: "./rashifal-page.component.scss",
})
export class RashifalPageComponent implements OnInit, OnDestroy {
  private pageAttr = inject(PageAttrService);
  private api = inject(ApiService);
  private toast = inject(ToastService);
  readonly language = inject(LanguageService);

  private static readonly PAGE_NAME = "rashifal";

  readonly signs = signal<ZodiacSign[]>([]);
  readonly faqs = signal<Faq[]>([]);
  readonly reviews = signal<SampleReview[]>([]);

  constructor() {
    document.body.setAttribute("data-page", RashifalPageComponent.PAGE_NAME);
  }

  ngOnInit(): void {
    this.pageAttr.set("rashifal");
    this.api.rashifal().subscribe({
      next: (r) => {
        this.signs.set(r.signs);
        this.faqs.set(r.faqs);
        this.reviews.set(r.reviews);
      },
      error: (error) => this.toast.notifyApiError(error),
    });
  }

  ngOnDestroy(): void {
    if (document.body.getAttribute("data-page") === RashifalPageComponent.PAGE_NAME) {
      document.body.removeAttribute("data-page");
    }
  }

  /** "Monday, 13 January 2025" — locale follows the language switcher. */
  dateLabel(): string {
    const locale = this.language.language() === "hi" ? "hi-IN" : "en-IN";
    return new Date().toLocaleDateString(locale, {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }

  signName(sign: ZodiacSign): string {
    if (this.language.language() === "hi" && sign.name_hi) return sign.name_hi;
    return sign.name_en;
  }

  signText(sign: ZodiacSign): string {
    if (this.language.language() === "hi" && sign.text_hi) return sign.text_hi;
    return sign.text_en;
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
