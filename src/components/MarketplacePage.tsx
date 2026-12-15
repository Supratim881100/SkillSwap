import { AlertCircle, Calendar, Check, Clock, Search, Star, X } from "lucide-react";
import { useEffect, useState } from "react";
import { formatCredits, formatDateTime, formatShortDate } from "../lib/format";
import {
  filterAndSortOffers,
  getAvailableSlots,
  getAvailableSlotsCount,
  isOfferFullyBooked,
} from "../lib/skillswapEngine";
import {
  SKILL_CATEGORIES,
  SKILL_LEVELS,
  type MarketplaceFilters,
  type MarketplaceSortOption,
  type Member,
  type SkillOffer,
  type SkillSwapState,
} from "../types/skillswap";
import { MemberAvatar } from "./ui/MemberAvatar";

interface MarketplacePageProps {
  state: SkillSwapState;
  activeMember: Member;
  now: Date;
  filters: MarketplaceFilters;
  onFiltersChange: (next: MarketplaceFilters) => void;
  selectedOfferId: string | null;
  onSelectOfferId: (offerId: string | null) => void;
  onBookSlot: (offerId: string, slotId: string) => { ok: boolean; error?: string };
}

export function MarketplacePage({
  state,
  activeMember,
  now,
  filters,
  onFiltersChange,
  selectedOfferId,
  onSelectOfferId,
  onBookSlot,
}: MarketplacePageProps) {
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);

  const filteredOffers = filterAndSortOffers(state.offers, filters, now);
  const selectedOffer: SkillOffer | undefined = state.offers.find(
    (o) => o.id === selectedOfferId,
  );

  useEffect(() => {
    setBookingError(null);
    if (selectedOffer) {
      const firstOpen = getAvailableSlots(selectedOffer, now)[0];
      setSelectedSlotId(firstOpen ? firstOpen.id : null);
    } else {
      setSelectedSlotId(null);
    }
  }, [selectedOfferId]);

  const activeBalance = state.balances[activeMember.id] ?? 0;

  function handleConfirmBooking() {
    if (!selectedOffer) return;
    if (!selectedSlotId) {
      setBookingError("Please select an available future time slot first.");
      return;
    }
    const result = onBookSlot(selectedOffer.id, selectedSlotId);
    if (!result.ok) {
      setBookingError(result.error ?? "Booking could not be completed.");
    } else {
      setBookingError(null);
      onSelectOfferId(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      {/* Page Header */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Skill Marketplace
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Search peer mentoring sessions, inspect upcoming 7-day slots, and book using time
            credits.
          </p>
        </div>

        <div className="text-left sm:text-right">
          <p className="text-xs font-medium text-slate-500">Booking as {activeMember.name}</p>
          <p className="font-mono text-base font-semibold text-indigo-700 tabular-nums">
            {formatCredits(activeBalance)} available
          </p>
        </div>
      </div>

      {/* Search, Filter & Sort Toolbar */}
      <div className="mt-6 space-y-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={filters.search}
              onChange={(e) => onFiltersChange({ ...filters, search: e.target.value })}
              placeholder="Search by skill title, topic, or mentor name..."
              aria-label="Search skill offers"
              className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <label className="sr-only" htmlFor="marketplace-level-filter">
              Filter by level
            </label>
            <select
              id="marketplace-level-filter"
              value={filters.level}
              onChange={(e) =>
                onFiltersChange({
                  ...filters,
                  level: e.target.value as MarketplaceFilters["level"],
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
            >
              <option value="All">All Levels</option>
              {SKILL_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="sr-only" htmlFor="marketplace-sort">
              Sort offers
            </label>
            <select
              id="marketplace-sort"
              value={filters.sortBy}
              onChange={(e) =>
                onFiltersChange({
                  ...filters,
                  sortBy: e.target.value as MarketplaceSortOption,
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
            >
              <option value="rating_desc">Sort: Highest Rated</option>
              <option value="cost_asc">Sort: Lowest Credits</option>
              <option value="cost_desc">Sort: Highest Credits</option>
              <option value="slots_desc">Sort: Most Open Slots</option>
            </select>
          </div>
        </div>

        {/* Category Segmented Controls */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
          {(["All", ...SKILL_CATEGORIES] as const).map((cat) => {
            const active = filters.category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onFiltersChange({ ...filters, category: cat })}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {cat}
              </button>
            );
          })}

          {(filters.search || filters.category !== "All" || filters.level !== "All") && (
            <button
              type="button"
              onClick={() =>
                onFiltersChange({
                  search: "",
                  category: "All",
                  level: "All",
                  sortBy: filters.sortBy,
                })
              }
              className="ml-auto text-xs font-medium text-indigo-700 hover:text-indigo-800 whitespace-nowrap"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Results Count */}
      <div className="mt-5 flex items-center justify-between text-xs text-slate-500 tabular-nums">
        <span>
          Showing {filteredOffers.length} of {state.offers.length} skill offers
        </span>
      </div>

      {/* Offer Grid */}
      {filteredOffers.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <p className="font-display text-lg font-semibold text-slate-900">
            No matching skill offers found
          </p>
          <p className="mt-1.5 text-sm text-slate-600">
            Try clearing your search query or switching category and difficulty filters.
          </p>
          <button
            type="button"
            onClick={() =>
              onFiltersChange({
                search: "",
                category: "All",
                level: "All",
                sortBy: "rating_desc",
              })
            }
            className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
          >
            Reset Marketplace Filters
          </button>
        </div>
      ) : (
        <div className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredOffers.map((offer) => {
            const openCount = getAvailableSlotsCount(offer, now);
            const fullyBooked = isOfferFullyBooked(offer, now);
            const isOwnOffer = offer.mentorId === activeMember.id;
            const mentor = state.members.find((m) => m.id === offer.mentorId);
            const nextSlot = getAvailableSlots(offer, now)[0];

            return (
              <article
                key={offer.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 hover:border-slate-300 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-500">
                      {offer.category}
                      <span className="mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      {offer.level}
                      <span className="mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      <span className="tabular-nums">{offer.duration} min</span>
                    </span>

                    {isOwnOffer && (
                      <span className="font-medium text-indigo-700 whitespace-nowrap">
                        Your Offer
                      </span>
                    )}
                  </div>

                  <h2 className="mt-2 font-display text-lg font-semibold text-slate-900 leading-snug">
                    {offer.title}
                  </h2>

                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    {offer.description}
                  </p>
                </div>

                <div className="mt-5">
                  <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <MemberAvatar member={mentor} name={offer.mentorName} size="sm" />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-900 truncate">
                          {offer.mentorName}
                        </p>
                        <p className="text-xs text-slate-500 inline-flex items-center gap-1 tabular-nums">
                          <Star
                            className="h-3 w-3 fill-amber-400 text-amber-400"
                            aria-hidden="true"
                          />
                          {offer.rating.toFixed(1)} ({offer.ratingCount})
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="font-mono text-sm font-semibold text-indigo-700 tabular-nums">
                        {formatCredits(offer.creditCost)}
                      </p>
                      <p
                        className={`text-xs font-medium tabular-nums ${
                          fullyBooked ? "text-rose-700" : "text-emerald-700"
                        }`}
                      >
                        {fullyBooked
                          ? "Fully Booked"
                          : `${openCount} ${openCount === 1 ? "slot" : "slots"} available`}
                      </p>
                    </div>
                  </div>

                  {nextSlot && (
                    <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      <span>Next slot: {formatShortDate(nextSlot.startIso)}</span>
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => onSelectOfferId(offer.id)}
                    className={`mt-4 w-full rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${
                      fullyBooked
                        ? "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                        : isOwnOffer
                          ? "border border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
                          : "bg-indigo-600 text-white hover:bg-indigo-700"
                    }`}
                  >
                    {fullyBooked
                      ? "Fully Booked — View Details"
                      : isOwnOffer
                        ? "View Your Offer"
                        : "Select Time Slot & Book"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Offer Detail & Slot Booking Dialog */}
      {selectedOffer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="offer-modal-title"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  {selectedOffer.category} · {selectedOffer.level} ·{" "}
                  <span className="tabular-nums">{selectedOffer.duration} minutes</span> ·{" "}
                  <span className="font-mono text-indigo-700">{selectedOffer.id}</span>
                </p>
                <h2
                  id="offer-modal-title"
                  className="mt-1 font-display text-xl font-bold text-slate-900"
                >
                  {selectedOffer.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onSelectOfferId(null)}
                aria-label="Close offer details"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-slate-50 p-4">
              <div className="flex items-center gap-3">
                <MemberAvatar
                  member={state.members.find((m) => m.id === selectedOffer.mentorId)}
                  name={selectedOffer.mentorName}
                  size="md"
                />
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Mentor: {selectedOffer.mentorName}
                  </p>
                  <p className="text-xs text-slate-600 inline-flex items-center gap-1 tabular-nums">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {selectedOffer.rating.toFixed(1)} average rating ({selectedOffer.ratingCount}{" "}
                    reviews)
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500">Session Cost</p>
                <p className="font-mono text-lg font-bold text-indigo-700 tabular-nums">
                  {formatCredits(selectedOffer.creditCost)}
                </p>
              </div>
            </div>

            <p className="mt-4 text-sm text-slate-700 leading-relaxed">
              {selectedOffer.description}
            </p>

            {/* Selectable Slots */}
            <div className="mt-6">
              <h3 className="text-sm font-semibold text-slate-900">
                Available Time Slots (Next 7 Days)
              </h3>
              <div className="mt-3 space-y-2">
                {selectedOffer.slots.map((slot) => {
                  const isPast = new Date(slot.startIso).getTime() <= now.getTime();
                  const unavailable = slot.isBooked || isPast;
                  const isSelected = selectedSlotId === slot.id && !unavailable;

                  return (
                    <button
                      key={slot.id}
                      type="button"
                      disabled={unavailable}
                      onClick={() => {
                        setSelectedSlotId(slot.id);
                        setBookingError(null);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm transition-colors ${
                        unavailable
                          ? "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400"
                          : isSelected
                            ? "border-indigo-600 bg-indigo-50/70 text-slate-900"
                            : "border-slate-200 bg-white text-slate-800 hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="font-medium tabular-nums">
                          {formatDateTime(slot.startIso)}
                        </span>
                      </div>

                      {slot.isBooked ? (
                        <span className="text-xs font-medium text-rose-600">Booked</span>
                      ) : isPast ? (
                        <span className="text-xs font-medium text-slate-400">Elapsed</span>
                      ) : isSelected ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700">
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Selected
                        </span>
                      ) : (
                        <span className="text-xs font-medium text-emerald-700">Available</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Inline Validation / Error Banner */}
            {bookingError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-900"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{bookingError}</span>
              </div>
            )}

            {selectedOffer.mentorId === activeMember.id && (
              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700">
                You are currently viewing your own offer as <strong>{activeMember.name}</strong>.
                Self-booking is blocked—switch demo students in the header to test booking this
                session.
              </div>
            )}

            {/* Recent Learner Reviews */}
            {state.reviews.filter((r) => r.offerId === selectedOffer.id).length > 0 && (
              <div className="mt-6 border-t border-slate-100 pt-4">
                <h3 className="text-sm font-semibold text-slate-900">Learner Reviews</h3>
                <div className="mt-2.5 space-y-2.5">
                  {state.reviews
                    .filter((r) => r.offerId === selectedOffer.id)
                    .map((review) => (
                      <div
                        key={review.id}
                        className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between text-slate-700">
                          <span className="font-semibold">{review.learnerName}</span>
                          <span className="inline-flex items-center gap-1 font-semibold tabular-nums">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                            {review.rating}/5
                          </span>
                        </div>
                        <p className="mt-1 text-slate-600">{review.comment}</p>
                      </div>
                    ))}
                </div>
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => onSelectOfferId(null)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
              <button
                type="button"
                disabled={isOfferFullyBooked(selectedOffer, now)}
                onClick={handleConfirmBooking}
                className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300 transition-colors"
              >
                {isOfferFullyBooked(selectedOffer, now)
                  ? "Fully Booked"
                  : `Confirm Booking (${formatCredits(selectedOffer.creditCost)})`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
