import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterModule, Routes } from "@angular/router";
import { FormsModule } from "@angular/forms";
import { SharedModule } from "../../shared/shared.module";
import { HomePageComponent } from "./home-page/home-page.component";
import { SearchPageComponent } from "./search-page/search-page.component";

const routes: Routes = [
  { path: "", component: HomePageComponent, title: "DivyaSeva — Temple & Devotion" },
  { path: "search", component: SearchPageComponent, title: "Search | DivyaSeva" }
];

/**
 * Home feature module (NgModule architecture — no standalone).
 * Public URLs are identical to the static prototype.
 */
@NgModule({
  declarations: [HomePageComponent, SearchPageComponent],
  imports: [CommonModule, FormsModule, SharedModule, RouterModule.forChild(routes)],
})
export class HomeModule {}
