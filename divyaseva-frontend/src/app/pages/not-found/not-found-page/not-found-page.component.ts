import { ChangeDetectionStrategy, Component, OnInit, inject } from "@angular/core";
import { PageAttrService } from "../../../shared/page-attr.service";

@Component({
  selector: "app-not-found-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./not-found-page.component.html",
  styleUrl: "./not-found-page.component.scss",
})
export class NotFoundPageComponent implements OnInit {
  private pageAttr = inject(PageAttrService);

  ngOnInit(): void {
    // no data-page-specific CSS for this page
  }
}
