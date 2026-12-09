import { Pipe, PipeTransform } from "@angular/core";

/** ₹1,101 — identical to the static rupees() helper. */
@Pipe({ standalone: false, name: "rupees" })
export class RupeesPipe implements PipeTransform {
  transform(amount: number | null | undefined): string {
    const value = Number(amount || 0);
    return `₹${value.toLocaleString("en-IN")}`;
  }
}

/** "11 Nov 2026" style dates, matching the static prettyDate(). */
@Pipe({ standalone: false, name: "prettyDate" })
export class PrettyDatePipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    if (!value) return "";
    const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }
}
