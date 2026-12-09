import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterModule } from "@angular/router";
import { FormsModule } from "@angular/forms";
import { SharedModule } from "../../../shared/shared.module";
import { AdminShellComponent } from "./admin-shell/admin-shell.component";
import { StatusChipComponent } from "./status-chip/status-chip.component";

/**
 * Shared pieces of the staff dashboards: the sidebar shell and the
 * status chip. Imported by WorkspaceModule, OrgAdminModule and
 * SuperAdminModule.
 */
@NgModule({
  declarations: [AdminShellComponent, StatusChipComponent],
  imports: [CommonModule, FormsModule, RouterModule, SharedModule],
  exports: [CommonModule, FormsModule, RouterModule, SharedModule, AdminShellComponent, StatusChipComponent],
})
export class AdminSharedModule {}
