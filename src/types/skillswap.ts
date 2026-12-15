export type AppModule = "home" | "marketplace" | "wallet" | "sessions" | "mentor";

export const SKILL_CATEGORIES = [
  "Programming",
  "AI & ML",
  "Design",
  "Languages",
  "Academics",
  "Creative",
] as const;

export type SkillCategory = (typeof SKILL_CATEGORIES)[number];

export const SKILL_LEVELS = ["Beginner", "Intermediate", "Advanced"] as const;
export type SkillLevel = (typeof SKILL_LEVELS)[number];

export type SessionDuration = 30 | 60;
export type BookingStatus = "Booked" | "Completed" | "Cancelled";
export type LedgerEntryType = "booking_debit" | "cancellation_refund" | "mentor_earning";
export type MarketplaceSortOption = "rating_desc" | "cost_asc" | "cost_desc" | "slots_desc";

export interface Member {
  id: string;
  name: string;
  major: string;
  bio: string;
  avatarUrl?: string;
  initials: string;
}

export interface TimeSlot {
  id: string;
  startIso: string;
  isBooked: boolean;
  bookingId?: string;
}

export interface SkillOffer {
  id: string;
  title: string;
  mentorId: string;
  mentorName: string;
  category: SkillCategory;
  description: string;
  level: SkillLevel;
  duration: SessionDuration;
  creditCost: number;
  rating: number;
  ratingCount: number;
  slots: TimeSlot[];
  createdAt: string;
}

export interface Booking {
  id: string;
  offerId: string;
  offerTitle: string;
  category: SkillCategory;
  slotId: string;
  learnerId: string;
  learnerName: string;
  mentorId: string;
  mentorName: string;
  startIso: string;
  duration: SessionDuration;
  creditCost: number;
  status: BookingStatus;
  createdAt: string;
  cancelledAt?: string;
  completedAt?: string;
  refundAmount: number;
  mentorCredited: boolean;
  rated: boolean;
  rating?: number;
  reviewText?: string;
}

export interface LedgerEntry {
  id: string;
  memberId: string;
  type: LedgerEntryType;
  amount: number;
  timestamp: string;
  description: string;
  bookingId: string;
}

export interface Review {
  id: string;
  offerId: string;
  bookingId: string;
  learnerId: string;
  learnerName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface SkillSwapState {
  version: number;
  activeMemberId: string;
  members: Member[];
  balances: Record<string, number>;
  offers: SkillOffer[];
  bookings: Booking[];
  ledger: LedgerEntry[];
  reviews: Review[];
  idCounter: number;
}

export interface MarketplaceFilters {
  search: string;
  category: SkillCategory | "All";
  level: SkillLevel | "All";
  sortBy: MarketplaceSortOption;
}

export interface CreateOfferInput {
  mentorId: string;
  title: string;
  category: SkillCategory;
  level: SkillLevel;
  duration: SessionDuration;
  creditCost: number;
  description: string;
  slotIsos: string[];
}

export type EngineResult<T = object> =
  | ({ ok: true; state: SkillSwapState } & T)
  | { ok: false; error: string };
