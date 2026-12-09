import { Injectable, signal } from "@angular/core";

export interface ToastMessage {
  id: number;
  text: string;
  isError: boolean;
}

/** Transient notifications (the .toast region of the static site). */
@Injectable({ providedIn: "root" })
export class ToastService {
  readonly messages = signal<ToastMessage[]>([]);
  private counter = 0;

  notify(text: string) {
    this.push(text, false);
  }

  notifyError(text: string) {
    this.push(text, true);
  }

  /** API error objects {error, status} from ApiService.pipe. */
  notifyApiError(error: unknown) {
    const text =
      typeof error === "string"
        ? error
        : ((error as { error?: string })?.error ?? "Something went wrong. Please try again.");
    this.push(text, true);
  }

  remove(id: number) {
    this.messages.update((list) => list.filter((m) => m.id !== id));
  }

  private push(text: string, isError: boolean) {
    const id = ++this.counter;
    this.messages.update((list) => [...list, { id, text, isError }]);
    setTimeout(() => this.remove(id), 3700);
  }
}
