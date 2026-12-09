import { ChangeDetectionStrategy, Component, computed, inject } from "@angular/core";
import { Router, RouterLink, RouterLinkActive } from "@angular/router";
import { LanguageService } from "../../core/language.service";
import { AuthService } from "../../core/auth.service";

/**
 * Site header — identical to the header script.js injected on every
 * static page: brand, main nav with active state, search/profile/
 * donate actions, mobile drawer. v2 adds role-aware workspace links
 * (super admin / org admin / manager / pujari) and logout.
 */
@Component({
  selector: "app-site-header",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./site-header.component.html",
  styleUrl: "./site-header.component.scss",
})
export class SiteHeader {
  readonly language = inject(LanguageService);
  readonly auth = inject(AuthService);
  private router = inject(Router);

  readonly navLinks = [
    { route: "/", label: "Home", exact: true },
    { route: "/puja", label: "Puja", exact: false },
    { route: "/chadhava", label: "Chadhava", exact: false },
    { route: "/temples", label: "Temples", exact: false },
    { route: "/rashifal", label: "Rashifal", exact: false },
    { route: "/gyan", label: "Gyan", exact: false },
    { route: "/contact", label: "Contact", exact: false },
  ];

  /** Role dashboard entry point ("Workspace" / "Admin" / "Super Admin"). */
  readonly staffLink = computed<{ route: string; label: string } | null>(() => {
    if (this.auth.isSuperAdmin()) return { route: "/super-admin", label: "Super Admin" };
    if (this.auth.isOrgAdmin()) return { route: "/org-admin", label: "Admin" };
    if (this.auth.isManager() || this.auth.isPujari()) return { route: "/workspace", label: "Workspace" };
    return null;
  });

  menuOpen = false;

  t(key: string): string {
    return this.language.t(key);
  }

  toggleMenu() {
    this.menuOpen = !this.menuOpen;
  }

  closeMenu() {
    this.menuOpen = false;
  }

  openProfile(event: Event) {
    event.preventDefault();
    this.closeMenu();
    if (!this.auth.isLoggedIn()) {
      this.router.navigateByUrl("/login");
      return;
    }
    this.router.navigateByUrl(this.auth.homeRoute());
  }

  logout(event: Event) {
    event.preventDefault();
    this.closeMenu();
    this.auth.logout();
    this.router.navigateByUrl("/");
  }
}
