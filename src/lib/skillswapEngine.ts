import { INITIAL_CREDITS, MAX_ACTIVE_BOOKINGS, MAX_SLOT_WINDOW_DAYS } from "../config";
import {
  SKILL_CATEGORIES,
  SKILL_LEVELS,
  type Booking,
  type CreateOfferInput,
  type EngineResult,
  type LedgerEntry,
  type MarketplaceFilters,
  type SkillOffer,
  type SkillSwapState,
} from "../types/skillswap";

export function computeMemberBalance(ledger: LedgerEntry[], memberId: string): number {
  const delta = ledger
    .filter((entry) => entry.memberId === memberId)
    .reduce((sum, entry) => sum + entry.amount, 0);
  return INITIAL_CREDITS + delta;
}

export function reconcileAllBalances(state: SkillSwapState): Record<string, number> {
  const nextBalances: Record<string, number> = {};
  for (const member of state.members) {
    nextBalances[member.id] = computeMemberBalance(state.ledger, member.id);
  }
  return nextBalances;
}

export function verifyStateInvariants(state: SkillSwapState): {
  valid: boolean;
  issues: string[];
} {
  const issues: string[] = [];

  for (const member of state.members) {
    const expected = computeMemberBalance(state.ledger, member.id);
    const actual = state.balances[member.id];
    if (actual !== expected) {
      issues.push(`Balance mismatch for ${member.name}: stored ${actual}, ledger ${expected}`);
    }
    if (actual < 0) {
      issues.push(`Negative balance for ${member.name}: ${actual}`);
    }
  }

  const txKeys = new Set<string>();
  for (const entry of state.ledger) {
    const key = `${entry.bookingId}::${entry.type}`;
    if (txKeys.has(key)) {
      issues.push(`Duplicate ledger transaction detected: ${key}`);
    }
    txKeys.add(key);
  }

  const occupiedSlots = new Set<string>();
  for (const booking of state.bookings) {
    if (booking.status === "Booked") {
      if (occupiedSlots.has(booking.slotId)) {
        issues.push(`Double-booked slot detected: ${booking.slotId}`);
      }
      occupiedSlots.add(booking.slotId);
    }
  }

  return {
    valid: issues.length === 0,
    issues,
  };
}

export function getAvailableSlots(offer: SkillOffer, now: Date = new Date()) {
  const nowMs = now.getTime();
  return offer.slots
    .filter((slot) => !slot.isBooked && new Date(slot.startIso).getTime() > nowMs)
    .sort((a, b) => new Date(a.startIso).getTime() - new Date(b.startIso).getTime());
}

export function getAvailableSlotsCount(offer: SkillOffer, now: Date = new Date()): number {
  return getAvailableSlots(offer, now).length;
}

export function isOfferFullyBooked(offer: SkillOffer, now: Date = new Date()): boolean {
  return getAvailableSlotsCount(offer, now) === 0;
}

export function filterAndSortOffers(
  offers: SkillOffer[],
  filters: MarketplaceFilters,
  now: Date = new Date(),
): SkillOffer[] {
  const query = filters.search.trim().toLowerCase();

  const filtered = offers.filter((offer) => {
    if (filters.category !== "All" && offer.category !== filters.category) {
      return false;
    }
    if (filters.level !== "All" && offer.level !== filters.level) {
      return false;
    }
    if (query.length > 0) {
      const hay = `${offer.title} ${offer.mentorName} ${offer.category} ${offer.description}`.toLowerCase();
      if (!hay.includes(query)) {
        return false;
      }
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (filters.sortBy) {
      case "rating_desc":
        if (b.rating !== a.rating) return b.rating - a.rating;
        return a.creditCost - b.creditCost;
      case "cost_asc":
        if (a.creditCost !== b.creditCost) return a.creditCost - b.creditCost;
        return b.rating - a.rating;
      case "cost_desc":
        if (b.creditCost !== a.creditCost) return b.creditCost - a.creditCost;
        return b.rating - a.rating;
      case "slots_desc": {
        const slotsA = getAvailableSlotsCount(a, now);
        const slotsB = getAvailableSlotsCount(b, now);
        if (slotsB !== slotsA) return slotsB - slotsA;
        return b.rating - a.rating;
      }
      default:
        return 0;
    }
  });
}

export function switchActiveMember(state: SkillSwapState, memberId: string): EngineResult {
  const exists = state.members.some((m) => m.id === memberId);
  if (!exists) {
    return { ok: false, error: "Selected member profile could not be found." };
  }
  return {
    ok: true,
    state: {
      ...state,
      activeMemberId: memberId,
    },
  };
}

export function bookSession(
  state: SkillSwapState,
  params: { learnerId: string; offerId: string; slotId: string },
  now: Date = new Date(),
): EngineResult<{ booking: Booking }> {
  const { learnerId, offerId, slotId } = params;

  const learner = state.members.find((m) => m.id === learnerId);
  if (!learner) {
    return { ok: false, error: "Learner profile not found." };
  }

  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer) {
    return { ok: false, error: "Skill offer not found." };
  }

  if (offer.mentorId === learnerId) {
    return { ok: false, error: "You cannot book your own skill offer." };
  }

  const slot = offer.slots.find((s) => s.id === slotId);
  if (!slot) {
    return { ok: false, error: "Selected time slot does not exist." };
  }

  const existingActiveSlotBooking = state.bookings.some(
    (b) => b.slotId === slotId && b.status === "Booked",
  );
  if (slot.isBooked || existingActiveSlotBooking) {
    return { ok: false, error: "This time slot is already booked." };
  }

  const nowMs = now.getTime();
  const newStartMs = new Date(slot.startIso).getTime();
  if (Number.isNaN(newStartMs) || newStartMs <= nowMs) {
    return { ok: false, error: "This time slot is no longer in the future." };
  }

  const learnerActiveBookings = state.bookings.filter(
    (b) => b.learnerId === learnerId && b.status === "Booked",
  );
  if (learnerActiveBookings.length >= MAX_ACTIVE_BOOKINGS) {
    return {
      ok: false,
      error: `You already have ${MAX_ACTIVE_BOOKINGS} active bookings. Complete or cancel an existing session first.`,
    };
  }

  const newEndMs = newStartMs + offer.duration * 60 * 1000;
  const overlappingBooking = state.bookings.find((b) => {
    if (b.status !== "Booked") return false;
    if (b.learnerId !== learnerId && b.mentorId !== learnerId) return false;
    const existingStartMs = new Date(b.startIso).getTime();
    const existingEndMs = existingStartMs + b.duration * 60 * 1000;
    return newStartMs < existingEndMs && existingStartMs < newEndMs;
  });

  if (overlappingBooking) {
    return {
      ok: false,
      error: `This slot overlaps with your active session "${overlappingBooking.offerTitle}".`,
    };
  }

  const currentBalance = computeMemberBalance(state.ledger, learnerId);
  if (currentBalance < offer.creditCost) {
    return {
      ok: false,
      error: `Insufficient credits. This session requires ${offer.creditCost} credits, and your balance is ${currentBalance}.`,
    };
  }

  const nextCounter = state.idCounter + 1;
  const bookingId = `BK-${nextCounter}`;
  const ledgerId = `TX-${nextCounter}`;

  const newBooking: Booking = {
    id: bookingId,
    offerId: offer.id,
    offerTitle: offer.title,
    category: offer.category,
    slotId: slot.id,
    learnerId: learner.id,
    learnerName: learner.name,
    mentorId: offer.mentorId,
    mentorName: offer.mentorName,
    startIso: slot.startIso,
    duration: offer.duration,
    creditCost: offer.creditCost,
    status: "Booked",
    createdAt: now.toISOString(),
    refundAmount: 0,
    mentorCredited: false,
    rated: false,
  };

  const debitEntry: LedgerEntry = {
    id: ledgerId,
    memberId: learner.id,
    type: "booking_debit",
    amount: -offer.creditCost,
    timestamp: now.toISOString(),
    description: `Booked "${offer.title}" with ${offer.mentorName}`,
    bookingId,
  };

  const nextOffers = state.offers.map((o) =>
    o.id === offer.id
      ? {
          ...o,
          slots: o.slots.map((s) =>
            s.id === slot.id ? { ...s, isBooked: true, bookingId } : s,
          ),
        }
      : o,
  );

  const nextLedger = [debitEntry, ...state.ledger];
  const nextState: SkillSwapState = {
    ...state,
    idCounter: nextCounter,
    offers: nextOffers,
    bookings: [newBooking, ...state.bookings],
    ledger: nextLedger,
    balances: {
      ...state.balances,
      [learner.id]: computeMemberBalance(nextLedger, learner.id),
    },
  };

  return { ok: true, state: nextState, booking: newBooking };
}

export function getBookingRefundPreview(booking: Booking, now: Date = new Date()): {
  canCancel: boolean;
  refundAmount: number;
  policyLabel: string;
  reason?: string;
} {
  if (booking.status !== "Booked") {
    return {
      canCancel: false,
      refundAmount: 0,
      policyLabel: "Unavailable",
      reason: "Only Booked sessions can be cancelled.",
    };
  }

  const startMs = new Date(booking.startIso).getTime();
  const nowMs = now.getTime();

  if (nowMs >= startMs) {
    return {
      canCancel: false,
      refundAmount: 0,
      policyLabel: "Session started",
      reason: "Sessions cannot be cancelled after their scheduled start time.",
    };
  }

  const hoursUntilStart = (startMs - nowMs) / (1000 * 60 * 60);
  if (hoursUntilStart >= 2) {
    return {
      canCancel: true,
      refundAmount: booking.creditCost,
      policyLabel: "Full refund (cancelled 2+ hours before start)",
    };
  }

  const partial = Math.floor(booking.creditCost / 2);
  return {
    canCancel: true,
    refundAmount: partial,
    policyLabel: `50% late-cancellation refund (${partial} of ${booking.creditCost} credits)`,
  };
}

export function cancelBooking(
  state: SkillSwapState,
  params: { bookingId: string; actorMemberId: string },
  now: Date = new Date(),
): EngineResult<{ refundAmount: number }> {
  const { bookingId, actorMemberId } = params;
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: "Booking could not be found." };
  }

  if (booking.learnerId !== actorMemberId) {
    return { ok: false, error: "Only the learner who booked this session can cancel it." };
  }

  if (booking.status !== "Booked") {
    return { ok: false, error: "Only active Booked sessions can be cancelled." };
  }

  const alreadyRefunded = state.ledger.some(
    (e) => e.bookingId === bookingId && e.type === "cancellation_refund",
  );
  if (alreadyRefunded) {
    return { ok: false, error: "A refund has already been issued for this booking." };
  }

  const preview = getBookingRefundPreview(booking, now);
  if (!preview.canCancel) {
    return { ok: false, error: preview.reason ?? "This booking cannot be cancelled." };
  }

  const refundAmount = preview.refundAmount;
  const nextCounter = state.idCounter + 1;

  const nextBookings = state.bookings.map((b) =>
    b.id === bookingId
      ? {
          ...b,
          status: "Cancelled" as const,
          cancelledAt: now.toISOString(),
          refundAmount,
        }
      : b,
  );

  const nextOffers = state.offers.map((o) =>
    o.id === booking.offerId
      ? {
          ...o,
          slots: o.slots.map((s) =>
            s.id === booking.slotId ? { ...s, isBooked: false, bookingId: undefined } : s,
          ),
        }
      : o,
  );

  let nextLedger = state.ledger;
  if (refundAmount > 0) {
    const refundEntry: LedgerEntry = {
      id: `TX-${nextCounter}`,
      memberId: booking.learnerId,
      type: "cancellation_refund",
      amount: refundAmount,
      timestamp: now.toISOString(),
      description: `Refund for cancelled session "${booking.offerTitle}"`,
      bookingId: booking.id,
    };
    nextLedger = [refundEntry, ...state.ledger];
  }

  const nextState: SkillSwapState = {
    ...state,
    idCounter: nextCounter,
    offers: nextOffers,
    bookings: nextBookings,
    ledger: nextLedger,
    balances: {
      ...state.balances,
      [booking.learnerId]: computeMemberBalance(nextLedger, booking.learnerId),
    },
  };

  return { ok: true, state: nextState, refundAmount };
}

export function completeBooking(
  state: SkillSwapState,
  params: { bookingId: string; actorMemberId: string },
  now: Date = new Date(),
): EngineResult<{ earnedCredits: number }> {
  const { bookingId, actorMemberId } = params;
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: "Booking could not be found." };
  }

  if (booking.mentorId !== actorMemberId) {
    return { ok: false, error: "Only the mentor for this session can mark it completed." };
  }

  if (booking.status === "Cancelled") {
    return { ok: false, error: "Cancelled sessions cannot be completed." };
  }

  const alreadyCredited = state.ledger.some(
    (e) => e.bookingId === bookingId && e.type === "mentor_earning",
  );
  if (booking.status === "Completed" || booking.mentorCredited || alreadyCredited) {
    return { ok: false, error: "This session has already been completed and credited." };
  }

  const startMs = new Date(booking.startIso).getTime();
  if (now.getTime() < startMs) {
    return {
      ok: false,
      error: "Sessions can only be marked completed after their scheduled start time.",
    };
  }

  const nextCounter = state.idCounter + 1;
  const earningEntry: LedgerEntry = {
    id: `TX-${nextCounter}`,
    memberId: booking.mentorId,
    type: "mentor_earning",
    amount: booking.creditCost,
    timestamp: now.toISOString(),
    description: `Earned credits for mentoring "${booking.offerTitle}"`,
    bookingId: booking.id,
  };

  const nextLedger = [earningEntry, ...state.ledger];
  const nextBookings = state.bookings.map((b) =>
    b.id === bookingId
      ? {
          ...b,
          status: "Completed" as const,
          completedAt: now.toISOString(),
          mentorCredited: true,
        }
      : b,
  );

  const nextState: SkillSwapState = {
    ...state,
    idCounter: nextCounter,
    bookings: nextBookings,
    ledger: nextLedger,
    balances: {
      ...state.balances,
      [booking.mentorId]: computeMemberBalance(nextLedger, booking.mentorId),
    },
  };

  return { ok: true, state: nextState, earnedCredits: booking.creditCost };
}

export function rateBooking(
  state: SkillSwapState,
  params: { bookingId: string; learnerId: string; rating: number; reviewText?: string },
  now: Date = new Date(),
): EngineResult<{ newAverageRating: number }> {
  const { bookingId, learnerId, rating, reviewText = "" } = params;
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: "Booking could not be found." };
  }

  if (booking.learnerId !== learnerId) {
    return { ok: false, error: "Only the learner who attended this session can rate it." };
  }

  if (booking.status !== "Completed") {
    return { ok: false, error: "Only completed sessions can be rated." };
  }

  if (booking.rated) {
    return { ok: false, error: "You have already rated this session." };
  }

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { ok: false, error: "Rating must be a whole number from 1 to 5." };
  }

  const offer = state.offers.find((o) => o.id === booking.offerId);
  if (!offer) {
    return { ok: false, error: "Associated skill offer could not be found." };
  }

  const trimmedComment = reviewText.trim();
  const nextCount = offer.ratingCount + 1;
  const nextAverage = Number(((offer.rating * offer.ratingCount + rating) / nextCount).toFixed(2));
  const nextCounter = state.idCounter + 1;

  const newReview = {
    id: `REV-${nextCounter}`,
    offerId: offer.id,
    bookingId: booking.id,
    learnerId: booking.learnerId,
    learnerName: booking.learnerName,
    rating,
    comment: trimmedComment || "Clear, practical peer mentoring session.",
    createdAt: now.toISOString(),
  };

  const nextBookings = state.bookings.map((b) =>
    b.id === bookingId
      ? { ...b, rated: true, rating, reviewText: newReview.comment }
      : b,
  );

  const nextOffers = state.offers.map((o) =>
    o.id === offer.id
      ? { ...o, rating: nextAverage, ratingCount: nextCount }
      : o,
  );

  const nextState: SkillSwapState = {
    ...state,
    idCounter: nextCounter,
    bookings: nextBookings,
    offers: nextOffers,
    reviews: [newReview, ...state.reviews],
  };

  return { ok: true, state: nextState, newAverageRating: nextAverage };
}

export function createOffer(
  state: SkillSwapState,
  input: CreateOfferInput,
  now: Date = new Date(),
): EngineResult<{ offer: SkillOffer }> {
  const mentor = state.members.find((m) => m.id === input.mentorId);
  if (!mentor) {
    return { ok: false, error: "Mentor profile not found." };
  }

  const title = input.title.trim();
  if (title.length < 4 || title.length > 80) {
    return { ok: false, error: "Offer title must be between 4 and 80 characters." };
  }

  if (!SKILL_CATEGORIES.includes(input.category)) {
    return { ok: false, error: "Please select a valid skill category." };
  }

  if (!SKILL_LEVELS.includes(input.level)) {
    return { ok: false, error: "Please select Beginner, Intermediate, or Advanced." };
  }

  if (input.duration !== 30 && input.duration !== 60) {
    return { ok: false, error: "Session duration must be 30 or 60 minutes." };
  }

  if (!Number.isInteger(input.creditCost) || input.creditCost < 1 || input.creditCost > 5) {
    return { ok: false, error: "Credit cost must be a whole number between 1 and 5." };
  }

  const description = input.description.trim();
  if (description.length < 15 || description.length > 400) {
    return { ok: false, error: "Description must be between 15 and 400 characters." };
  }

  if (!Array.isArray(input.slotIsos) || input.slotIsos.length === 0) {
    return { ok: false, error: "Add at least one valid future time slot within the next 7 days." };
  }

  const nowMs = now.getTime();
  const maxMs = nowMs + MAX_SLOT_WINDOW_DAYS * 24 * 60 * 60 * 1000;
  const uniqueTimestamps = new Set<number>();

  const parsedSlots = [];
  for (const rawIso of input.slotIsos) {
    const ts = new Date(rawIso).getTime();
    if (Number.isNaN(ts)) {
      return { ok: false, error: "One or more time slots have an invalid date/time." };
    }
    if (ts <= nowMs) {
      return { ok: false, error: "All offer time slots must be scheduled in the future." };
    }
    if (ts > maxMs) {
      return {
        ok: false,
        error: `All offer time slots must fall within the next ${MAX_SLOT_WINDOW_DAYS} days.`,
      };
    }
    if (uniqueTimestamps.has(ts)) {
      return { ok: false, error: "Duplicate time slots are not allowed on the same offer." };
    }
    uniqueTimestamps.add(ts);
    parsedSlots.push(new Date(ts).toISOString());
  }

  let nextCounter = state.idCounter + 1;
  const offerId = `OFF-${nextCounter}`;

  const slots = parsedSlots
    .sort((a, b) => new Date(a).getTime() - new Date(b).getTime())
    .map((iso) => {
      nextCounter += 1;
      return {
        id: `SLOT-${nextCounter}`,
        startIso: iso,
        isBooked: false,
      };
    });

  const newOffer: SkillOffer = {
    id: offerId,
    title,
    mentorId: mentor.id,
    mentorName: mentor.name,
    category: input.category,
    description,
    level: input.level,
    duration: input.duration,
    creditCost: input.creditCost,
    rating: 5.0,
    ratingCount: 0,
    slots,
    createdAt: now.toISOString(),
  };

  const nextState: SkillSwapState = {
    ...state,
    idCounter: nextCounter,
    offers: [newOffer, ...state.offers],
  };

  return { ok: true, state: nextState, offer: newOffer };
}
