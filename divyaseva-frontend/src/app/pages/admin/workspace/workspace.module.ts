import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterModule, Routes } from "@angular/router";
import { FormsModule, ReactiveFormsModule } from "@angular/forms";
import { AdminSharedModule } from "../admin-shared/admin-shared.module";
import { AdminShellComponent } from "../admin-shared/admin-shell/admin-shell.component";
import { WorkspacePageComponent } from "./workspace-page/workspace-page.component";

const routes: Routes = [
  {
    path: "",
    component: AdminShellComponent,
    children: [
    { path: "", component: WorkspacePageComponent, title: "Staff Workspace | DivyaSeva" }
    ],
  },
];

/**
 * WorkspaceModule — staff area (guard applied in app.routes.ts).
 */
@NgModule({
  declarations: [WorkspacePageComponent],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    AdminSharedModule,
    RouterModule.forChild(routes),
  ],
})
export class WorkspaceModule {}
