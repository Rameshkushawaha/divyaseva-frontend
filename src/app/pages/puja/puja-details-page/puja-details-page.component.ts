import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { ApiService } from "../../../core/api.service";
import { AuthService } from "../../../core/auth.service";
import { ToastService } from "../../../core/toast.service";
import { LoginDialogService } from "../../../shared/login-dialog.service";
import { PageAttrService } from "../../../shared/page-attr.service";
import { PACKAGE_DEVOTEES } from "../../../core/models";
import type { Puja, PujaPackage } from "../../../core/models";

/**
 * puja-details.html — hero, tabbed overview, the four package price
 * cards (price = puja.price × package devotees) and the booking gate:
 * "Book a puja" opens the shared login dialog for guests, then both
 * paths continue to /book-puja with puja/package/date query params.
 */
@Component({
  selector: "app-puja-details-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./puja-details-page.component.html",
  styleUrl: "./puja-details-page.component.scss",
})
export class PujaDetailsPageComponent implements OnInit {
  private pageAttr = inject(PageAttrService);
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private login = inject(LoginDialogService);
  private toast = inject(ToastService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  readonly tabs = [
    { id: "about", label: "About" },
    { id: "temple", label: "Temple Details" },
    { id: "benefits", label: "Benefits" },
    { id: "process", label: "Puja Process" },
    { id: "why", label: "Why Perform" },
    { id: "participate", label: "How to Participate" },
  ] as const;

  readonly activeTab = signal<string>("about");
  readonly puja = signal<Puja | null>(null);

  selectedPackage: PujaPackage | "" = "";
  selectedDate = "";

  ngOnInit(): void {
    this.pageAttr.set("puja-details");
    const slug = this.route.snapshot.queryParamMap.get("puja");
    if (!slug) {
      this.router.navigate(["/puja"], { replaceUrl: true });
      return;
    }
    this.api.puja(slug).subscribe({
      next: (r) => this.puja.set(r.puja),
      error: () => this.router.navigate(["/puja"], { replaceUrl: true }),
    });
  }

  heroImage(): string {
    return this.puja()?.detail_image || this.puja()?.image || "assets/ritual-diya.svg";
  }

  /** "Deity · duration" hero line (empty until the puja loads). */
  deityLine(): string {
    const puja = this.puja();
    return puja ? `${puja.deity} · ${puja.duration}` : "";
  }

  deityDescription(): string {
    const puja = this.puja();
    return puja
      ? `This puja is centered on ${puja.deity}. The focus and practices may vary across family and temple traditions.`
      : "";
  }

  whyDescription(): string {
    const puja = this.puja();
    return puja
      ? `${puja.description} Devotees may choose this prayer as a moment for reflection and a personal sankalp. Its meaning is personal; the ritual does not guarantee health, financial or other outcomes.`
      : "";
  }

  setTab(id: string) {
    this.activeTab.set(id);
  }

  /** Arrow/Home/End keyboard support, same behaviour as script.js. */
  onTabKeydown(event: KeyboardEvent) {
    const target = event.target as HTMLElement;
    const buttons = Array.from(
      target.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? [],
    );
    const index = buttons.indexOf(target as HTMLButtonElement);
    if (index < 0 || !buttons.length) return;
    let next = index;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % buttons.length;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp")
      next = (index - 1 + buttons.length) % buttons.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = buttons.length - 1;
    else return;
    event.preventDefault();
    const tab = this.tabs[next];
    this.activeTab.set(tab.id);
    buttons[next].focus();
  }

  /** Package price card amount: puja price × package devotees. */
  packagePrice(code: string): number {
    return (this.puja()?.price ?? 0) * (PACKAGE_DEVOTEES[code] ?? 1);
  }

  todayIso(): string {
    return new Date().toISOString().slice(0, 10);
  }

  /** Per-package "Book Puja" buttons: select the radio, then book. */
  bookPackage(code: PujaPackage) {
    this.selectedPackage = code;
    this.startBooking(code);
  }

  /** "Book a puja" submit for the selected radio package. */
  bookSelectedPackage() {
    if (!this.selectedPackage) {
      this.toast.notifyError("Select a package to continue.");
      return;
    }
    this.startBooking(this.selectedPackage);
  }

  private startBooking(packageCode: PujaPackage) {
    const puja = this.puja();
    if (!puja) return;
    if (this.auth.isLoggedIn()) {
      this.goToBooking(packageCode);
      return;
    }
    this.login
      .open({
        flowLabel: "CONTINUE TO BOOKING",
        title: "Login to continue",
        selection: puja.name,
      })
      .then((result) => {
        if (result) this.goToBooking(packageCode);
      });
  }

  private goToBooking(packageCode: PujaPackage) {
    const puja = this.puja();
    if (!puja) return;
    this.router.navigate(["/book-puja"], {
      queryParams: {
        puja: puja.slug,
        package: packageCode,
        ...(this.selectedDate ? { date: this.selectedDate } : {}),
      },
    });
  }
}
