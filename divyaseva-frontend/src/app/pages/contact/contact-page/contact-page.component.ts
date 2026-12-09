import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject, signal } from "@angular/core";
import { ApiService } from "../../../core/api.service";
import { PageAttrService } from "../../../shared/page-attr.service";
import { ToastService } from "../../../core/toast.service";

/**
 * contact.html — the message form is now backed by
 * POST /api/contact (persisted in contact_messages) instead of the
 * static "your message was not sent" demo.
 */
@Component({
  selector: "app-contact-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  templateUrl: "./contact-page.component.html",
  styleUrl: "./contact-page.component.scss",
})
export class ContactPageComponent implements OnInit, OnDestroy {
  private pageAttr = inject(PageAttrService);

  ngOnInit(): void {
    this.pageAttr.set("contact");
  }

  ngOnDestroy(): void {
    this.pageAttr.clear();
  }
  private api = inject(ApiService);
  private toast = inject(ToastService);

  readonly status = signal("");
  readonly submitting = signal(false);

  name = "";
  email = "";
  message = "";

  submit() {
    if (this.submitting()) return;
    if (!this.name.trim() || !this.email.trim() || !this.message.trim()) return;
    this.submitting.set(true);
    this.status.set("");
    this.api.contact(this.name.trim(), this.email.trim(), this.message.trim()).subscribe({
      next: (response) => {
        this.status.set(response.message);
        this.toast.notify("Message sent successfully.");
        this.name = "";
        this.email = "";
        this.message = "";
        this.submitting.set(false);
      },
      error: (error) => {
        this.status.set(
          typeof error === "string" ? error : error?.error || "Could not send your message. Please try again.",
        );
        this.submitting.set(false);
      },
    });
  }
}
