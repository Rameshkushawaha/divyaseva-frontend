import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from "@angular/core";
import { AdminService } from "../../../../core/admin.service";
import { ToastService } from "../../../../core/toast.service";
import type { AuditLogRow, LoginLogRow, Organization } from "../../../../core/models";

/**
 * Super admin "Audit & Login Logs" page — two tabs over the immutable
 * platform trails. Audit tab filters by organization, action substring
 * and row limit, and can expand a row to show the recorded before/after
 * change payload. Login tab filters by phone and shows success/failure.
 */
@Component({
  selector: "app-super-logs-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./super-logs-page.component.html",
  styleUrl: "./super-logs-page.component.scss",
})
export class SuperLogsPageComponent implements OnInit {
  private admin = inject(AdminService);
  private toast = inject(ToastService);

  readonly tab = signal<"audit" | "login">("audit");
  readonly orgs = signal<Organization[]>([]);

  // Audit tab state.
  auditOrgId = "";
  auditAction = "";
  auditLimit = "50";
  readonly auditRows = signal<AuditLogRow[]>([]);
  readonly auditLoading = signal(true);
  readonly expandedId = signal<number | null>(null);

  // Login tab state.
  loginPhone = "";
  loginLimit = "50";
  readonly loginRows = signal<LoginLogRow[]>([]);
  readonly loginLoading = signal(true);

  readonly limits = ["50", "100", "200"] as const;

  ngOnInit(): void {
    this.loadAudit();
    this.loadLogin();
    // Org options for the audit filter (failure is non-fatal).
    this.admin.organizations().subscribe({
      next: ({ organizations }) => this.orgs.set(organizations),
      error: (error: unknown) => this.toast.notifyApiError(error),
    });
  }

  setTab(tab: "audit" | "login"): void {
    this.tab.set(tab);
    // Reload on each visit so the visible trail is fresh.
    if (tab === "audit") this.loadAudit();
    else this.loadLogin();
  }

  loadAudit(): void {
    this.auditLoading.set(true);
    this.admin
      .auditLogs({
        orgId: this.auditOrgId.trim() || undefined,
        action: this.auditAction.trim() || undefined,
        limit: Number(this.auditLimit) || 50,
      })
      .subscribe({
        next: ({ logs }) => {
          this.auditRows.set(logs);
          this.expandedId.set(null);
          this.auditLoading.set(false);
        },
        error: (error: unknown) => {
          this.toast.notifyApiError(error);
          this.auditLoading.set(false);
        },
      });
  }

  resetAuditFilters(): void {
    this.auditOrgId = "";
    this.auditAction = "";
    this.auditLimit = "50";
    this.loadAudit();
  }

  loadLogin(): void {
    this.loginLoading.set(true);
    this.admin
      .loginLogs({ phone: this.loginPhone.trim() || undefined, limit: Number(this.loginLimit) || 50 })
      .subscribe({
        next: ({ logs }) => {
          this.loginRows.set(logs);
          this.loginLoading.set(false);
        },
        error: (error: unknown) => {
          this.toast.notifyApiError(error);
          this.loginLoading.set(false);
        },
      });
  }

  resetLoginFilters(): void {
    this.loginPhone = "";
    this.loginLimit = "50";
    this.loadLogin();
  }

  toggleExpand(logId: number): void {
    this.expandedId.update((current) => (current === logId ? null : logId));
  }

  /** Pretty before/after payload for the expanded audit row. */
  changesJson(log: AuditLogRow): string {
    if (!log.changes || (!log.changes.before && !log.changes.after)) {
      return "No change payload recorded for this entry.";
    }
    return JSON.stringify(log.changes, null, 2);
  }

  /** UUIDs are truncated to 8 chars + "…" for table display. */
  truncate(id: string | null | undefined): string {
    if (!id) return "—";
    return id.length > 8 ? `${id.slice(0, 8)}…` : id;
  }

  /** "11 Nov 2026" — mirrors the shared prettyDate helper. */
  prettyDate(value: string | null | undefined): string {
    if (!value) return "—";
    const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);
    return Number.isNaN(date.getTime())
      ? value
      : date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  }
}
