import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterModule, Routes } from "@angular/router";
import { FormsModule, ReactiveFormsModule } from "@angular/forms";
import { AdminSharedModule } from "../admin-shared/admin-shared.module";
import { AdminShellComponent } from "../admin-shared/admin-shell/admin-shell.component";
import { OrgDashboardPageComponent } from "./org-dashboard-page/org-dashboard-page.component";
import { OrgTemplesPageComponent } from "./org-temples-page/org-temples-page.component";
import { OrgTempleDetailPageComponent } from "./org-temple-detail-page/org-temple-detail-page.component";
import { OrgOrdersPageComponent } from "./org-orders-page/org-orders-page.component";
import { OrgCatalogPageComponent } from "./org-catalog-page/org-catalog-page.component";
import { OrgStaffPageComponent } from "./org-staff-page/org-staff-page.component";

const routes: Routes = [
  {
    path: "",
    component: AdminShellComponent,
    children: [
    { path: "", component: OrgDashboardPageComponent, title: "Organization Overview | DivyaSeva" },
    { path: "temples", component: OrgTemplesPageComponent, title: "Our Temples | DivyaSeva" },
    { path: "temples/:id", component: OrgTempleDetailPageComponent, title: "Temple Management | DivyaSeva" },
    { path: "orders", component: OrgOrdersPageComponent, title: "Orders | DivyaSeva" },
    { path: "catalog", component: OrgCatalogPageComponent, title: "Catalog Management | DivyaSeva" },
    { path: "staff", component: OrgStaffPageComponent, title: "Staff Management | DivyaSeva" }
    ],
  },
];

/**
 * OrgAdminModule — staff area (guard applied in app.routes.ts).
 */
@NgModule({
  declarations: [OrgDashboardPageComponent, OrgTemplesPageComponent, OrgTempleDetailPageComponent, OrgOrdersPageComponent, OrgCatalogPageComponent, OrgStaffPageComponent],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    AdminSharedModule,
    RouterModule.forChild(routes),
  ],
})
export class OrgAdminModule {}
