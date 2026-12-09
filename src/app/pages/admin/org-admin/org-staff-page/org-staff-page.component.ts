import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from "@angular/core";
import { forkJoin } from "rxjs";
import { AdminService } from "../../../../core/admin.service";
import { ToastService } from "../../../../core/toast.service";
import type { AdminTemple, StaffMember } from "../../../../core/models";

/**
 * /org-admin/staff — "Staff Management": the organization's staff roster
 * with activate/deactivate controls and the invite-staff form (managers
 * and pujaris, created against one temple with a shared password).
 */
@Component({
  selector: "app-org-staff-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./org-staff-page.component.html",
  styleUrl: "./org-staff-page.component.scss",
})
export class OrgStaffPageComponent implements OnInit {
  private admin = inject(AdminService);
  private toast = inject(ToastService);

  readonly staff = signal<StaffMember[]>([]);
  readonly temples = signal<AdminTemple[]>([]);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly showForm = signal(false);

  readonly roles = ["temple_manager", "pujari"];

  form = {
    fullName: "",
    phone: "",
    email: "",
    role: "temple_manager",
    templeId: "",
    password: "",
    designation: "",
    specialization: "",
    experienceYears: null as number | null,
  };

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    forkJoin({
      staff: this.admin.orgStaff(),
      temples: this.admin.orgTemples(),
    }).subscribe({
      next: (data) => {
        this.staff.set(data.staff.staff);
        this.temples.set(data.temples.temples);
        this.loading.set(false);
      },
      error: (error) => {
        this.toast.notifyApiError(error);
        this.loading.set(false);
      },
    });
  }

  toggleForm(): void {
    this.showForm.update((open) => !open);
    if (this.showForm()) this.resetForm();
  }

  invite(): void {
    if (this.busy()) return;
    const f = this.form;
    if (!f.fullName.trim()) {
      this.toast.notifyError("Full name is required.");
      return;
    }
    if (!/^[0-9]{10}$/.test(f.phone.trim())) {
      this.toast.notifyError("Enter a valid 10-digit mobile number.");
      return;
    }
    if (!f.role || !f.templeId) {
      this.toast.notifyError("Choose a role and a temple.");
      return;
    }
    if (f.password.length < 8) {
      this.toast.notifyError("Password must be at least 8 characters.");
      return;
    }
    const isPujari = f.role === "pujari";
    this.busy.set(true);
    this.admin
      .inviteStaff({
        fullName: f.fullName.trim(),
        phone: f.phone.trim(),
        email: f.email.trim() || undefined,
        role: f.role as "temple_manager" | "pujari",
        templeId: f.templeId,
        password: f.password,
        designation: f.designation.trim() || undefined,
        specialization: isPujari ? f.specialization.trim() || undefined : undefined,
        experienceYears: isPujari && f.experienceYears ? Number(f.experienceYears) : undefined,
      })
      .subscribe({
        next: ({ staff }) => {
          this.busy.set(false);
          this.toast.notify(`Staff invited. ${staff.fullName} can log in at /staff-login.`);
          this.showForm.set(false);
          this.resetForm();
          this.load();
        },
        error: (error) => {
          this.busy.set(false);
          this.toast.notifyApiError(error);
        },
      });
  }

  setActive(member: StaffMember, isActive: boolean): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.admin.setStaffActive(member.userId, isActive).subscribe({
      next: () => {
        this.busy.set(false);
        this.toast.notify(`${member.fullName} ${isActive ? "activated" : "deactivated"}.`);
        this.load();
      },
      error: (error) => {
        this.busy.set(false);
        this.toast.notifyApiError(error);
      },
    });
  }

  private resetForm(): void {
    this.form = {
      fullName: "",
      phone: "",
      email: "",
      role: "temple_manager",
      templeId: "",
      password: "",
      designation: "",
      specialization: "",
      experienceYears: null as number | null,
    };
  }
}
