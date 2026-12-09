/* Shared TypeScript models mirroring the PostgreSQL schema and the
   JSON responses of the DivyaSeva REST API. */

export interface Puja {
  slug: string;
  name: string;
  category: string;
  popular_category: string | null;
  deity: string;
  price: number;
  duration: string;
  image: string;
  detail_image?: string | null;
  temple_name: string;
  description: string;
  full_description?: string | null;
}

export interface Temple {
  slug: string;
  name: string;
  city: string;
  state: string;
  region: string;
  deity: string;
  image: string;
  image_fallback?: string | null;
  description: string;
  detail?: string | null;
}

export interface Offering {
  slug: string;
  name: string;
  category: string;
  price: number;
  image: string;
  description: string;
}

export interface ChadhavaCampaign {
  slug: string;
  name: string;
  label: string;
  event_date: string | null;
  event_date_label: string | null;
  deity: string | null;
  temple: string;
  type: string | null;
  occasion: string | null;
  location: string | null;
  amount: number;
  image: string;
  alt_text: string | null;
  categories: string[];
  description: string;
}

export interface DonationCause {
  slug: string;
  name: string;
  category: string;
  intention: string;
  suggested_amount: number;
  image: string;
  alt_text: string | null;
  description: string;
  detail?: string | null;
}

export interface GyanArticle {
  slug: string;
  title: string;
  category: string;
  excerpt: string;
  image: string;
}

export interface ZodiacSign {
  slug: string;
  name_en: string;
  name_hi: string;
  symbol: string;
  text_en: string;
  text_hi: string | null;
}

export interface Faq {
  question: string;
  answer: string;
}

export interface SampleReview {
  author_name: string;
  author_city: string | null;
  rating: number;
  comment: string;
}

export interface Panchang {
  entry_date: string;
  city: string;
  samvat_label: string;
  tithi: string | null;
  nakshatra: string | null;
  sunrise: string | null;
  sunset: string | null;
  muhurat: string | null;
}

export interface HomeData {
  popularPujas: Puja[];
  offerings: Offering[];
  featuredTemples: Temple[];
  panchang: Panchang | null;
  faqs: Faq[];
}

export interface UserProfile {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  gender: string | null;
  birthDate: string | null;
  birthplace: string | null;
  role: string;
}

export interface BookingAddon {
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface MyBooking {
  reference_no: string;
  preferred_date: string;
  devotees: number;
  participants: string;
  gotra: string | null;
  whatsapp_number: string;
  calling_number: string;
  aashirwad_box: boolean;
  puja_amount: number;
  addons_amount: number;
  total_amount: number;
  status: string;
  created_at: string;
  puja_name: string;
  puja_slug: string;
  duration: string;
  package_name: string;
  temple_name: string | null;
  time_label: string | null;
  addons: BookingAddon[];
}

export interface MyChadhavaRequest {
  reference_no: string;
  devotee_name: string;
  phone: string;
  gotra: string | null;
  intention: string | null;
  campaign_amount: number;
  addons_amount: number;
  total_amount: number;
  payment_method: string;
  status: string;
  created_at: string;
  campaign_name: string;
  campaign_slug: string;
  event_date: string | null;
  event_date_label: string | null;
  campaign_temple: string;
  addons: BookingAddon[];
}

export interface MyDonation {
  reference_no: string;
  seva_type: string;
  amount: number;
  devotee_name: string;
  donation_date: string;
  purpose: string | null;
  status: string;
  created_at: string;
  cause_name: string;
  cause_slug: string;
}

export interface RequestCounts {
  bookings: number;
  offerings: number;
  donations: number;
  total: number;
}

/* Checkout state (replaces sessionStorage handoffs) */

export type PujaPackage = "individual" | "partner" | "family" | "joint-family";

export interface PujaCheckout {
  pujaSlug: string;
  packageCode: PujaPackage | "";
  preferredDate?: string;
  time?: string;
  templeSlug?: string;
  devotees: number;
  addons: { offeringSlug: string; quantity: number }[];
  participants?: string;
  gotra?: string;
  whatsappNumber?: string;
  callingNumber?: string;
  aashirwadBox?: "yes" | "no";
  referenceNo?: string;
  totalAmount?: number;
}

export interface ChadhavaCheckout {
  campaign: ChadhavaCampaign;
  packageCode: "individual";
  selectedServices: Record<string, number>;
  details?: { name: string; phone: string; gotra?: string; intention?: string };
  paymentMethod?: string;
  referenceNo?: string;
  totalAmount?: number;
}

export const PACKAGE_NAMES: Record<string, string> = {
  individual: "Individual Puja",
  partner: "Partner Puja",
  family: "Family Puja",
  "joint-family": "Joint Family Puja",
};

export const PACKAGE_DEVOTEES: Record<string, number> = {
  individual: 1,
  partner: 2,
  family: 5,
  "joint-family": 10,
};

export const TIME_NAMES: Record<string, string> = {
  "07:00": "7:00 AM",
  "09:00": "9:00 AM",
  "11:00": "11:00 AM",
  "17:00": "5:00 PM",
};

/* ====================== v2 — MULTI-TENANT / RBAC MODELS ====================== */

/** One scoped staff role from user_roles (org/temple bounded). */
export interface ScopedRole {
  role: "org_admin" | "temple_manager" | "pujari";
  orgId: string;
  templeId: string | null;
  orgName?: string | null;
  templeName?: string | null;
}

/** Session user: profile + role scopes (devotees have an empty scopes array). */
export interface SessionUser extends UserProfile {
  scopes: ScopedRole[];
}

export interface RefreshResponse {
  token: string;
  refreshToken: string;
  user: SessionUser;
}

/* ------------------------------ staff views ------------------------------ */

export interface StaffBooking {
  id: string;
  reference_no: string;
  preferred_date: string;
  devotees: number;
  participants: string;
  gotra: string | null;
  whatsapp_number: string;
  calling_number: string;
  aashirwad_box: boolean;
  puja_amount: number;
  addons_amount: number;
  total_amount: number;
  status: string;
  performed_status: string;
  created_at: string;
  puja_name: string;
  temple_name: string;
  package_name: string;
  assigned_pujari_name: string | null;
  addons: BookingAddon[];
}

export interface StaffChadhava {
  id: string;
  reference_no: string;
  devotee_name: string;
  phone: string;
  gotra: string | null;
  intention: string | null;
  campaign_amount: number;
  addons_amount: number;
  total_amount: number;
  status: string;
  performed_status: string;
  created_at: string;
  campaign_name: string;
  temple_name: string;
  assigned_pujari_name: string | null;
}

export interface StaffOverview {
  stats: { assigned: number; scheduled: number; in_progress: number; completed: number };
  upcoming: StaffBooking[];
}

export interface PujariOption {
  userId: string;
  fullName: string;
  templeId: string;
  templeName: string;
  specialization: string | null;
}

/* ----------------------------- org admin views ---------------------------- */

export interface OrgOverview {
  temples: { live: number; ready: number; kycPending: number; total: number };
  orders: { bookingsPending: number; bookingsTotal: number; chadhavaPending: number; donationsConfirmed: number };
  revenue: { month: number; total: number };
  recent: { reference_no: string; kind: string; label: string; amount: number; status: string; created_at: string }[];
}

export interface AdminTemple {
  id: string;
  orgId: string;
  orgName?: string;
  slug: string;
  name: string;
  city: string;
  state: string;
  region: string;
  deity: string;
  image: string;
  description: string;
  detail?: string | null;
  status: string;
  onboardingStep: number;
  kycStatus: string;
  goLiveAt?: string | null;
  isFeatured: boolean;
  isActive: boolean;
}

export interface KycDocument {
  id: string;
  docType: string;
  docNumber: string | null;
  fileUrl: string;
  status: string;
  remarks: string | null;
  createdAt: string;
}

export interface PaymentAccount {
  id: string;
  templeId: string | null;
  method: "upi_qr" | "gateway" | "bank_transfer";
  provider: string;
  upiVpa: string | null;
  qrImageUrl: string | null;
  accountHolder: string | null;
  accountNumberMasked: string | null;
  ifscMasked: string | null;
  isVerified: boolean;
  isActive: boolean;
}

export interface StaffMember {
  userId: string;
  fullName: string;
  phone: string;
  email: string | null;
  role: string;
  templeId: string | null;
  templeName: string | null;
  staffRole: string | null;
  designation: string | null;
  specialization: string | null;
  isActive: boolean;
}

export interface GoLiveStep {
  key: string;
  label: string;
  done: boolean;
}

export interface GoLiveChecklist {
  steps: GoLiveStep[];
  canGoLive: boolean;
}

export interface OrgTempleDetail {
  temple: AdminTemple;
  kycDocuments: KycDocument[];
  paymentAccounts: PaymentAccount[];
  staff: StaffMember[];
  goLive: GoLiveChecklist;
}

export interface AdminPuja extends Puja {
  id: string;
  templeId: string | null;
  isActive: boolean;
}

export interface AdminCampaign extends ChadhavaCampaign {
  id: string;
  templeId: string;
  isActive: boolean;
}

export interface AdminCause extends DonationCause {
  id: string;
  templeId: string;
  isActive: boolean;
}

/* ---------------------------- super admin views --------------------------- */

export interface SuperOverview {
  orgs: number;
  temples: number;
  liveTemples: number;
  devotees: number;
  bookings: number;
  donations: number;
  revenueMonth: number;
}

export interface Organization {
  id: string;
  slug: string;
  name: string;
  legalName: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  city: string | null;
  state: string | null;
  planCode: string;
  status: string;
  templeCount?: number;
  createdAt: string;
}

export interface AdminUser {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  role: string;
  isActive: boolean;
  scopes: ScopedRole[];
  createdAt: string;
}

export interface AuditLogRow {
  id: number;
  actorPhone: string | null;
  actorRoles: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  templeId: string | null;
  orgId: string | null;
  ip: string | null;
  createdAt: string;
  changes?: { before?: Record<string, unknown> | null; after?: Record<string, unknown> | null } | null;
}

export interface LoginLogRow {
  id: number;
  phone: string | null;
  roleAttempted: string | null;
  method: string;
  success: boolean;
  failureReason: string | null;
  ip: string | null;
  createdAt: string;
}

export interface PaymentRecord {
  reference_no: string;
  request_type: string;
  method: string;
  amount: number;
  status: string;
  created_at: string;
  paid_at: string | null;
  upi_vpa?: string | null;
  qr_image_url?: string | null;
}
