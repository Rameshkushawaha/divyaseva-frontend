import { Injectable } from "@angular/core";

/**
 * Mirrors the static site's <body data-page="..."> attribute, which
 * scopes many CSS rules (body[data-page="puja"] …) to one page. Each
 * page component sets its id on init and clears it on destroy.
 */
@Injectable({ providedIn: "root" })
export class PageAttrService {
  private current: string | null = null;

  set(page: string) {
    if (this.current && document.body.getAttribute("data-page") === this.current) {
      document.body.removeAttribute("data-page");
    }
    this.current = page;
    document.body.setAttribute("data-page", page);
  }

  clear() {
    if (this.current && document.body.getAttribute("data-page") === this.current) {
      document.body.removeAttribute("data-page");
    }
    this.current = null;
  }
}
