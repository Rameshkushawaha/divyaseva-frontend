import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { RouterLink } from "@angular/router";
import { LanguageService } from "../../core/language.service";

/** Site footer — identical to the static footer markup. */
@Component({
  standalone: false,
  selector: "app-site-footer",
  templateUrl: "./site-footer.component.html",
  styleUrl: "./site-footer.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
  })
export class SiteFooter {
  private language = inject(LanguageService);
  t(key: string): string {
    return this.language.t(key);
  }
}
