import { Injectable, signal } from "@angular/core";
import { HINDI_TEXT } from "./hindi-text";

export type Language = "en" | "hi";
const LANGUAGE_KEY = "divyaseva_language_v1";

/**
 * English/Hindi UI language switcher, identical to the static
 * prototype: every visible string is looked up through t() and the
 * choice persists across visits.
 */
@Injectable({ providedIn: "root" })
export class LanguageService {
  readonly language = signal<Language>(this.restore());

  setLanguage(language: Language) {
    this.language.set(language);
    try {
      localStorage.setItem(LANGUAGE_KEY, language);
    } catch {
      // storage may be unavailable
    }
  }

  toggle() {
    this.setLanguage(this.language() === "en" ? "hi" : "en");
  }

  /** Translate a UI string; falls back to the English key. */
  t(key: string): string {
    if (this.language() !== "hi") return key;
    return HINDI_TEXT[key] ?? key;
  }

  private restore(): Language {
    try {
      return localStorage.getItem(LANGUAGE_KEY) === "hi" ? "hi" : "en";
    } catch {
      return "en";
    }
  }
}
