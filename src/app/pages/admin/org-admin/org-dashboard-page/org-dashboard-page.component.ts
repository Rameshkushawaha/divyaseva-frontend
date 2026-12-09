import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from "@angular/core";
import { AdminService } from "../../../../core/admin.service";
import { ToastService } from "../../../../core/toast.service";
import type { OrgOverview } from "../../../../core/models";
import { PrettyDatePipe, RupeesPipe } from "../../../../shared/pipes/pipes";

/**
 * /org-admin — "Organization Overview": temple onboarding counters, the
 * order queues, revenue and the recent-activity feed. Action buttons
 * link to the temples and orders pages. Rendered inside AdminShellComponent.
 */
@Component({
  selector: "app-org-dashboard-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./org-dashboard-page.component.html",
  styleUrl: "./org-dashboard-page.component.scss",
})
export class OrgDashboardPageComponent implements OnInit {
  private admin = inject(AdminService);
  private toast = inject(ToastService);

  readonly overview = signal<OrgOverview | null>(null);
  readonly loading = signal(true);

  /* AdminSharedModule does not re-export SharedModule, so the rupees /
     prettyDate pipes are not usable as template pipes here — call their
     transform() through these helpers (identical output, no duplication). */
  private readonly rupeesPipe = new RupeesPipe();
  private readonly prettyDate = new PrettyDatePipe();

  money(amount: number | null | undefined): string {
    return this.rupeesPipe.transform(amount);
  }

  date(value: string | null | undefined): string {
    return this.prettyDate.transform(value);
  }

  titleCase(value: string): string {
    return value
      .replace(/_/g, " ")
      .replace(/\b\w/g, (char) => char.toUpperCase());
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.admin.orgOverview().subscribe({
      next: (overview) => {
        this.overview.set(overview);
        this.loading.set(false);
      },
      error: (error) => {
        this.toast.notifyApiError(error);
        this.loading.set(false);
      },
    });
  }
}
