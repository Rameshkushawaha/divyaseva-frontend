import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { LanguageService } from "../../core/language.service";
import { ToastService } from "../../core/toast.service";

/** Toast region — bottom-centre notifications (role=status/alert). */
@Component({
  standalone: false,
  selector: "app-toast-region",
  templateUrl: "./toast-region.component.html",
  styleUrl: "./toast-region.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
    })
export class ToastRegion {
  readonly toast = inject(ToastService);
  private language = inject(LanguageService);
  t(key: string): string {
    return this.language.t(key);
  }
}
