import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterModule, Routes } from "@angular/router";
import { FormsModule, ReactiveFormsModule } from "@angular/forms";
import { AdminSharedModule } from "../admin-shared/admin-shared.module";
import { AdminShellComponent } from "../admin-shared/admin-shell/admin-shell.component";
import { SuperDashboardPageComponent } from "./super-dashboard-page/super-dashboard-page.component";
import { SuperOrgsPageComponent } from "./super-orgs-page/super-orgs-page.component";
import { SuperUsersPageComponent } from "./super-users-page/super-users-page.component";
import { SuperTemplesPageComponent } from "./super-temples-page/super-temples-page.component";
import { SuperTempleDetailPageComponent } from "./super-temple-detail-page/super-temple-detail-page.component";
import { SuperLogsPageComponent } from "./super-logs-page/super-logs-page.component";

const routes: Routes = [
  {
    path: "",
    component: AdminShellComponent,
    children: [
    { path: "", component: SuperDashboardPageComponent, title: "Platform Overview | DivyaSeva" },
    { path: "organizations", component: SuperOrgsPageComponent, title: "Organizations | DivyaSeva" },
    { path: "users", component: SuperUsersPageComponent, title: "Users & Roles | DivyaSeva" },
    { path: "temples", component: SuperTemplesPageComponent, title: "Temples & KYC | DivyaSeva" },
    { path: "temples/:id", component: SuperTempleDetailPageComponent, title: "Temple Review | DivyaSeva" },
    { path: "logs", component: SuperLogsPageComponent, title: "Audit & Login Logs | DivyaSeva" }
    ],
  },
];

/**
 * SuperAdminModule — staff area (guard applied in app.routes.ts).
 */
@NgModule({
  declarations: [SuperDashboardPageComponent, SuperOrgsPageComponent, SuperUsersPageComponent, SuperTemplesPageComponent, SuperTempleDetailPageComponent, SuperLogsPageComponent],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    AdminSharedModule,
    RouterModule.forChild(routes),
  ],
})
export class SuperAdminModule {}
