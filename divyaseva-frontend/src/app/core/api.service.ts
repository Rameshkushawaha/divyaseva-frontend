import { Injectable } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { Observable, catchError, throwError } from "rxjs";
import { environment } from "../../environments/environment";
import type {
  BookingAddon,
  ChadhavaCampaign,
  DonationCause,
  Faq,
  GyanArticle,
  HomeData,
  MyBooking,
  MyChadhavaRequest,
  MyDonation,
  Offering,
  Puja,
  SampleReview,
  Temple,
  ZodiacSign,
} from "./models";

export interface ApiError {
  error: string;
  status: number;
}

export interface CreateBookingInput {
  pujaSlug: string;
  templeSlug?: string;
  packageCode: string;
  preferredDate: string;
  timeSlotId?: string;
  devotees: number;
  participants: string;
  gotra?: string;
  whatsappNumber: string;
  callingNumber: string;
  aashirwadBox?: boolean;
  addons?: { offeringSlug: string; quantity: number }[];
}

export interface CreateChadhavaInput {
  campaignSlug: string;
  devoteeName: string;
  phone: string;
  gotra?: string;
  intention?: string;
  addons?: { offeringSlug: string; quantity: number }[];
  paymentMethod?: string;
}

export interface CreateDonationInput {
  causeSlug: string;
  sevaType: string;
  amount: number;
  devoteeName: string;
  phone: string;
  email?: string;
  donationDate: string;
  panNumber?: string;
  country?: string;
  state?: string;
  city?: string;
  landmark?: string;
  address?: string;
  postalCode?: string;
  purpose?: string;
  paymentMethod?: string;
}

export interface PaymentSelectInput {
  requestType: "booking" | "chadhava" | "donation";
  referenceNo: string;
  method: "upi" | "card" | "netbanking";
  upiApp?: string;
}

@Injectable({ providedIn: "root" })
export class ApiService {
  /**
   * Base URL of every backend call — comes from environment.apiUrl:
   * "/api" in dev (proxy -> localhost:4000), the absolute Render URL
   * in the production build (environment.prod.ts).
   */
  readonly base = environment.apiUrl;

  constructor(private http: HttpClient) {}

  private get<T>(path: string, params?: Record<string, string>): Observable<T> {
    return this.http
      .get<T>(`${this.base}${path}`, { params: params as never })
      .pipe(catchError(this.toApiError));
  }

  private post<T>(path: string, body: unknown): Observable<T> {
    return this.http
      .post<T>(`${this.base}${path}`, body)
      .pipe(catchError(this.toApiError));
  }

  private toApiError = (error: { error?: { error?: string }; status?: number }) =>
    throwError(() => ({
      error: error?.error?.error || "Something went wrong. Please try again.",
      status: error?.status || 0,
    }));

  /* ---------------- catalog ---------------- */

  home(city?: string): Observable<HomeData> {
    return this.get<HomeData>("/home", city ? { city } : undefined);
  }

  search(q: string): Observable<{
    query: string;
    pujas: Puja[];
    offerings: Offering[];
    temples: Temple[];
  }> {
    return this.get("/search", { q });
  }

  pujas(category?: string, q?: string): Observable<{ total: number; pujas: Puja[] }> {
    const params: Record<string, string> = {};
    if (category && category !== "All") params["category"] = category;
    if (q) params["q"] = q;
    return this.get("/pujas", params);
  }

  puja(slug: string): Observable<{ puja: Puja }> {
    return this.get(`/pujas/${slug}`);
  }

  temples(region?: string, q?: string): Observable<{ total: number; temples: Temple[] }> {
    const params: Record<string, string> = {};
    if (region && region !== "All") params["region"] = region;
    if (q) params["q"] = q;
    return this.get("/temples", params);
  }

  temple(slug: string): Observable<{ temple: Temple }> {
    return this.get(`/temples/${slug}`);
  }

  offerings(): Observable<{ total: number; offerings: Offering[] }> {
    return this.get("/offerings");
  }

  campaigns(category?: string, q?: string): Observable<{ total: number; campaigns: ChadhavaCampaign[] }> {
    const params: Record<string, string> = {};
    if (category && category !== "all") params["category"] = category;
    if (q) params["q"] = q;
    return this.get("/campaigns", params);
  }

  campaign(slug: string): Observable<{ campaign: ChadhavaCampaign; offerings: Offering[] }> {
    return this.get(`/campaigns/${slug}`);
  }

  donationCauses(): Observable<{ total: number; causes: DonationCause[] }> {
    return this.get("/donation-causes");
  }

  donationCause(slug: string): Observable<{ cause: DonationCause }> {
    return this.get(`/donation-causes/${slug}`);
  }

  pujaPackages(): Observable<{ packages: { code: string; name: string; defaultDevotees: number }[] }> {
    return this.get("/puja-packages");
  }

  pujaTimeSlots(): Observable<{ slots: { id: string; label: string; startTime: string }[] }> {
    return this.get("/puja-time-slots");
  }

  /* ---------------- content ---------------- */

  gyanArticles(category?: string, q?: string): Observable<{ total: number; articles: GyanArticle[] }> {
    const params: Record<string, string> = {};
    if (category && category !== "all") params["category"] = category;
    if (q) params["q"] = q;
    return this.get("/gyan-articles", params);
  }

  rashifal(): Observable<{ signs: ZodiacSign[]; faqs: Faq[]; reviews: SampleReview[] }> {
    return this.get("/rashifal");
  }

  faqs(scope: string): Observable<{ faqs: Faq[] }> {
    return this.get("/faqs", { scope });
  }

  reviews(scope: string): Observable<{ reviews: SampleReview[] }> {
    return this.get("/reviews", { scope });
  }

  panchang(city?: string, date?: string): Observable<{ panchang: HomeData["panchang"] }> {
    const params: Record<string, string> = {};
    if (city) params["city"] = city;
    if (date) params["date"] = date;
    return this.get("/panchang", Object.keys(params).length ? params : undefined);
  }

  contact(name: string, email: string, message: string): Observable<{ message: string }> {
    return this.post("/contact", { name, email, message });
  }

  /* ---------------- orders (devotee) ---------------- */

  createBooking(input: CreateBookingInput): Observable<{ booking: MyBooking; referenceNo: string; totalAmount: number }> {
    return this.post("/bookings", input);
  }

  myBookings(): Observable<{ bookings: MyBooking[] }> {
    return this.get("/bookings/mine");
  }

  createChadhavaRequest(input: CreateChadhavaInput): Observable<{ request: MyChadhavaRequest; referenceNo: string }> {
    return this.post("/chadhava-requests", input);
  }

  myChadhavaRequests(): Observable<{ requests: MyChadhavaRequest[] }> {
    return this.get("/chadhava-requests/mine");
  }

  createDonation(input: CreateDonationInput): Observable<{ donation: MyDonation; referenceNo: string }> {
    return this.post("/donations", input);
  }

  myDonations(): Observable<{ donations: MyDonation[] }> {
    return this.get("/donations/mine");
  }

  /* ---------------- payments ---------------- */

  selectPaymentMethod(input: PaymentSelectInput): Observable<{
    payment: { referenceNo: string; method: string; amount: number; status: string };
    upi?: { vpa: string; qrImageUrl: string | null; note?: string };
  }> {
    return this.post("/payments/select", input);
  }

  mockConfirmPayment(referenceNo: string): Observable<{ payment: { status: string }; status: string }> {
    return this.post("/payments/mock-confirm", { referenceNo });
  }

  paymentStatus(referenceNo: string): Observable<{ payment: { status: string; method: string; amount: number } }> {
    return this.get(`/payments/${referenceNo}`);
  }

  addonLabel(addon: BookingAddon): string {
    return `${addon.name} x${addon.quantity}`;
  }
}
