import { ChangeDetectionStrategy, Component } from "@angular/core";

/**
 * Root shell: router outlet + persistent footer + toast region +
 * shared login dialog. Declared & bootstrapped by AppModule.
 */
@Component({
  selector: "app-root",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./app.component.html",
  styleUrl: "./app.component.scss",
})
export class AppComponent {}
