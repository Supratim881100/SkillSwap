import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { INITIAL_CREDITS, STORAGE_KEY, YOUR_ROLL_NUMBER } from "../config.ts";
import { createInitialState } from "../data/seedData.ts";
import {
  bookSession,
  cancelBooking,
  completeBooking,
  createOffer,
  filterAndSortOffers,
  getAvailableSlotsCount,
  isOfferFullyBooked,
  rateBooking,
  switchActiveMember,
  verifyStateInvariants,
} from "../lib/skillswapEngine.ts";
import { loadPersistedState, resetPersistedState, savePersistedState } from "../lib/storage.ts";

class MemoryStorage implements Pick<Storage, "getItem" | "setItem"> {
  private store = new Map<string, string>();
  getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.store.set(key, value);
  }
}

const BASE_NOW = new Date("2026-12-15T10:00:00.000Z");

test("1. Every demo member starts with exactly 10 credits and valid invariants", () => {
  const state = createInitialState(BASE_NOW);
  assert.equal(INITIAL_CREDITS, 10);
  assert.ok(state.members.length >= 6);
  for (const member of state.members) {
    assert.equal(state.balances[member.id], 10);
  }
  const check = verifyStateInvariants(state);
  assert.equal(check.valid, true, check.issues.join("; "));
});

test("2. Booking a 3-credit session leaves learner with 7 credits and creates 1 debit entry", () => {
  const state = createInitialState(BASE_NOW);
  // OFF-105 is Lucas's 3-credit Figma offer; book as Maya
  const res = bookSession(
    state,
    { learnerId: "mem-maya", offerId: "OFF-105", slotId: "SLOT-105-A" },
    BASE_NOW,
  );
  assert.equal(res.ok, true);
  if (!res.ok) return;

  assert.equal(res.state.balances["mem-maya"], 7);
  assert.equal(res.booking.status, "Booked");
  assert.equal(res.state.ledger.length, 1);
  assert.equal(res.state.ledger[0].amount, -3);
  assert.equal(res.state.ledger[0].bookingId, res.booking.id);
  assert.equal(verifyStateInvariants(res.state).valid, true);
});

test("3. Insufficient-credit and self-booking attempts are blocked", () => {
  let state = createInitialState(BASE_NOW);
  // Self-booking: Maya booking OFF-101 (Maya's offer)
  const selfRes = bookSession(
    state,
    { learnerId: "mem-maya", offerId: "OFF-101", slotId: "SLOT-101-A" },
    BASE_NOW,
  );
  assert.equal(selfRes.ok, false);
  if (!selfRes.ok) {
    assert.match(selfRes.error, /own skill offer/i);
  }

  // Drain Lucas's credits: book 5-credit OFF-112 and 4-credit OFF-102 -> 1 credit left
  const b1 = bookSession(
    state,
    { learnerId: "mem-lucas", offerId: "OFF-112", slotId: "SLOT-112-A" },
    BASE_NOW,
  );
  assert.equal(b1.ok, true);
  if (!b1.ok) return;
  state = b1.state;

  const b2 = bookSession(
    state,
    { learnerId: "mem-lucas", offerId: "OFF-102", slotId: "SLOT-102-A" },
    BASE_NOW,
  );
  assert.equal(b2.ok, true);
  if (!b2.ok) return;
  state = b2.state;
  assert.equal(state.balances["mem-lucas"], 1);

  // Try to book 3-credit OFF-101 with 1 credit left
  const lowRes = bookSession(
    state,
    { learnerId: "mem-lucas", offerId: "OFF-101", slotId: "SLOT-101-B" },
    BASE_NOW,
  );
  assert.equal(lowRes.ok, false);
  if (!lowRes.ok) {
    assert.match(lowRes.error, /Insufficient credits/i);
  }
});

test("4. Occupied slots, 4th active booking, and overlapping sessions are blocked", () => {
  let state = createInitialState(BASE_NOW);

  // Maya books OFF-105 SLOT-105-A (+5h, 60min, 3cr)
  const r1 = bookSession(
    state,
    { learnerId: "mem-maya", offerId: "OFF-105", slotId: "SLOT-105-A" },
    BASE_NOW,
  );
  assert.equal(r1.ok, true);
  if (!r1.ok) return;
  state = r1.state;

  // Another member tries to book already occupied SLOT-105-A
  const occupiedRes = bookSession(
    state,
    { learnerId: "mem-elena", offerId: "OFF-105", slotId: "SLOT-105-A" },
    BASE_NOW,
  );
  assert.equal(occupiedRes.ok, false);
  if (!occupiedRes.ok) {
    assert.match(occupiedRes.error, /already booked/i);
  }

  // Test overlapping session: Kenji books OFF-101 SLOT-101-A (+5h, 60min) then tries OFF-105 SLOT-105-B?
  // Note OFF-101 SLOT-101-A (+5h) and OFF-105 SLOT-105-A (+5h) overlap, let's test Kenji:
  // First Kenji books OFF-101 SLOT-101-A (+5h)
  const k1 = bookSession(
    state,
    { learnerId: "mem-kenji", offerId: "OFF-101", slotId: "SLOT-101-A" },
    BASE_NOW,
  );
  assert.equal(k1.ok, true);
  if (!k1.ok) return;

  // Create a custom offer by Elena with a slot at +5.5h so it overlaps Kenji's +5h..+6h booking
  const overlapOffer = createOffer(
    k1.state,
    {
      mentorId: "mem-elena",
      title: "Overlapping Test Session",
      category: "Academics",
      level: "Beginner",
      duration: 30,
      creditCost: 1,
      description: "Testing overlapping session rejection cleanly.",
      slotIsos: [new Date(BASE_NOW.getTime() + 5.5 * 60 * 60 * 1000).toISOString()],
    },
    BASE_NOW,
  );
  assert.equal(overlapOffer.ok, true);
  if (!overlapOffer.ok) return;

  const overlapAttempt = bookSession(
    overlapOffer.state,
    {
      learnerId: "mem-kenji",
      offerId: overlapOffer.offer.id,
      slotId: overlapOffer.offer.slots[0].id,
    },
    BASE_NOW,
  );
  assert.equal(overlapAttempt.ok, false);
  if (!overlapAttempt.ok) {
    assert.match(overlapAttempt.error, /overlaps/i);
  }

  // Test 4th active booking limit for Aisha (book 3 cheap 1-2 credit non-overlapping slots, then reject 4th)
  let aishaState = state;
  const a1 = bookSession(
    aishaState,
    { learnerId: "mem-aisha", offerId: "OFF-107", slotId: "SLOT-107-A" }, // 1cr, +4h
    BASE_NOW,
  );
  assert.equal(a1.ok, true);
  if (!a1.ok) return;
  aishaState = a1.state;

  const a2 = bookSession(
    aishaState,
    { learnerId: "mem-aisha", offerId: "OFF-111", slotId: "SLOT-111-A" }, // 1cr, +7h
    BASE_NOW,
  );
  assert.equal(a2.ok, true);
  if (!a2.ok) return;
  aishaState = a2.state;

  const a3 = bookSession(
    aishaState,
    { learnerId: "mem-aisha", offerId: "OFF-109", slotId: "SLOT-109-A" }, // 2cr, +8h
    BASE_NOW,
  );
  assert.equal(a3.ok, true);
  if (!a3.ok) return;
  aishaState = a3.state;

  const a4 = bookSession(
    aishaState,
    { learnerId: "mem-aisha", offerId: "OFF-110", slotId: "SLOT-110-A" }, // 2cr, +16h
    BASE_NOW,
  );
  assert.equal(a4.ok, false);
  if (!a4.ok) {
    assert.match(a4.error, /3 active bookings/i);
  }
});

test("5, 6, 7, 11. Cancellation refunds (5h before = 3cr, 1h before = 1cr), blocks post-start/completed, and reopens slot", () => {
  const state = createInitialState(BASE_NOW);
  // OFF-105 SLOT-105-A starts at BASE_NOW + 5h, costs 3 credits
  const booked = bookSession(
    state,
    { learnerId: "mem-maya", offerId: "OFF-105", slotId: "SLOT-105-A" },
    BASE_NOW,
  );
  assert.equal(booked.ok, true);
  if (!booked.ok) return;

  // Test 5: Cancel 5 hours before start -> full 3-credit refund & slot reopens
  const cancel5h = cancelBooking(
    booked.state,
    { bookingId: booked.booking.id, actorMemberId: "mem-maya" },
    BASE_NOW,
  );
  assert.equal(cancel5h.ok, true);
  if (!cancel5h.ok) return;
  assert.equal(cancel5h.refundAmount, 3);
  assert.equal(cancel5h.state.balances["mem-maya"], 10);
  const reopenedOffer = cancel5h.state.offers.find((o) => o.id === "OFF-105")!;
  assert.equal(reopenedOffer.slots.find((s) => s.id === "SLOT-105-A")!.isBooked, false);

  // Duplicate refund / cancel blocked
  const dupCancel = cancelBooking(
    cancel5h.state,
    { bookingId: booked.booking.id, actorMemberId: "mem-maya" },
    BASE_NOW,
  );
  assert.equal(dupCancel.ok, false);

  // Test 6: Rebook reopened slot, cancel 1 hour before start -> Math.floor(3/2) = 1 credit refund
  const rebooked = bookSession(
    cancel5h.state,
    { learnerId: "mem-maya", offerId: "OFF-105", slotId: "SLOT-105-A" },
    BASE_NOW,
  );
  assert.equal(rebooked.ok, true);
  if (!rebooked.ok) return;

  const oneHourBefore = new Date(
    new Date(rebooked.booking.startIso).getTime() - 60 * 60 * 1000,
  );
  const cancel1h = cancelBooking(
    rebooked.state,
    { bookingId: rebooked.booking.id, actorMemberId: "mem-maya" },
    oneHourBefore,
  );
  assert.equal(cancel1h.ok, true);
  if (!cancel1h.ok) return;
  assert.equal(cancel1h.refundAmount, 1);
  assert.equal(cancel1h.state.balances["mem-maya"], 8); // 10 - 3 + 1

  // Test 7: Cannot cancel after starting or after completion
  const rebooked2 = bookSession(
    cancel1h.state,
    { learnerId: "mem-maya", offerId: "OFF-105", slotId: "SLOT-105-A" },
    BASE_NOW,
  );
  assert.equal(rebooked2.ok, true);
  if (!rebooked2.ok) return;

  const afterStart = new Date(new Date(rebooked2.booking.startIso).getTime() + 5 * 60 * 1000);
  const lateAttempt = cancelBooking(
    rebooked2.state,
    { bookingId: rebooked2.booking.id, actorMemberId: "mem-maya" },
    afterStart,
  );
  assert.equal(lateAttempt.ok, false);
  if (!lateAttempt.ok) {
    assert.match(lateAttempt.error, /after their scheduled start time/i);
  }

  // Complete booking, then ensure cancellation is still rejected
  const completed = completeBooking(
    rebooked2.state,
    { bookingId: rebooked2.booking.id, actorMemberId: "mem-lucas" },
    afterStart,
  );
  assert.equal(completed.ok, true);
  if (!completed.ok) return;

  const cancelCompleted = cancelBooking(
    completed.state,
    { bookingId: rebooked2.booking.id, actorMemberId: "mem-maya" },
    BASE_NOW,
  );
  assert.equal(cancelCompleted.ok, false);
  assert.equal(verifyStateInvariants(completed.state).valid, true);
});

test("8 & 9. Early completion & duplicate earnings blocked; ratings allowed only once after completion", () => {
  const state = createInitialState(BASE_NOW);
  const booked = bookSession(
    state,
    { learnerId: "mem-maya", offerId: "OFF-105", slotId: "SLOT-105-A" },
    BASE_NOW,
  );
  assert.equal(booked.ok, true);
  if (!booked.ok) return;

  // Early completion blocked
  const early = completeBooking(
    booked.state,
    { bookingId: booked.booking.id, actorMemberId: "mem-lucas" },
    BASE_NOW,
  );
  assert.equal(early.ok, false);
  if (!early.ok) {
    assert.match(early.error, /after their scheduled start time/i);
  }

  // Rating before completion blocked
  const earlyRate = rateBooking(
    booked.state,
    { bookingId: booked.booking.id, learnerId: "mem-maya", rating: 5 },
    BASE_NOW,
  );
  assert.equal(earlyRate.ok, false);

  // Valid completion after start time
  const afterStart = new Date(new Date(booked.booking.startIso).getTime() + 30 * 60 * 1000);
  const completed = completeBooking(
    booked.state,
    { bookingId: booked.booking.id, actorMemberId: "mem-lucas" },
    afterStart,
  );
  assert.equal(completed.ok, true);
  if (!completed.ok) return;
  assert.equal(completed.state.balances["mem-lucas"], 13);

  // Duplicate completion / earning blocked
  const dupComplete = completeBooking(
    completed.state,
    { bookingId: booked.booking.id, actorMemberId: "mem-lucas" },
    afterStart,
  );
  assert.equal(dupComplete.ok, false);

  // Rating succeeds once after completion
  const rated = rateBooking(
    completed.state,
    {
      bookingId: booked.booking.id,
      learnerId: "mem-maya",
      rating: 5,
      reviewText: "Great Figma tokens walkthrough!",
    },
    afterStart,
  );
  assert.equal(rated.ok, true);
  if (!rated.ok) return;

  // Duplicate rating blocked
  const dupRate = rateBooking(
    rated.state,
    { bookingId: booked.booking.id, learnerId: "mem-maya", rating: 4 },
    afterStart,
  );
  assert.equal(dupRate.ok, false);
  assert.equal(verifyStateInvariants(rated.state).valid, true);
});

test("10. Offers without valid future slots within 7 days are rejected", () => {
  const state = createInitialState(BASE_NOW);
  const noSlots = createOffer(
    state,
    {
      mentorId: "mem-maya",
      title: "Invalid No-Slot Offer",
      category: "Programming",
      level: "Beginner",
      duration: 30,
      creditCost: 2,
      description: "Offer without any slots should be rejected.",
      slotIsos: [],
    },
    BASE_NOW,
  );
  assert.equal(noSlots.ok, false);

  const pastSlot = createOffer(
    state,
    {
      mentorId: "mem-maya",
      title: "Invalid Past-Slot Offer",
      category: "Programming",
      level: "Beginner",
      duration: 30,
      creditCost: 2,
      description: "Offer with past slot should be rejected.",
      slotIsos: [new Date(BASE_NOW.getTime() - 60_000).toISOString()],
    },
    BASE_NOW,
  );
  assert.equal(pastSlot.ok, false);

  const beyond7Days = createOffer(
    state,
    {
      mentorId: "mem-maya",
      title: "Invalid 9-Day Slot Offer",
      category: "Programming",
      level: "Beginner",
      duration: 30,
      creditCost: 2,
      description: "Offer with slot beyond 7 days should be rejected.",
      slotIsos: [new Date(BASE_NOW.getTime() + 9 * 24 * 60 * 60 * 1000).toISOString()],
    },
    BASE_NOW,
  );
  assert.equal(beyond7Days.ok, false);
});

test("12, 13, 16, 17. Member switching, localStorage persistence, malformed recovery, and reset", () => {
  const storage = new MemoryStorage();
  const initial = loadPersistedState(storage, BASE_NOW);
  assert.equal(initial.recoveredFromMalformed, false);

  const booked = bookSession(
    initial.state,
    { learnerId: "mem-maya", offerId: "OFF-105", slotId: "SLOT-105-A" },
    BASE_NOW,
  );
  assert.equal(booked.ok, true);
  if (!booked.ok) return;

  const switched = switchActiveMember(booked.state, "mem-lucas");
  assert.equal(switched.ok, true);
  if (!switched.ok) return;
  assert.equal(switched.state.activeMemberId, "mem-lucas");

  savePersistedState(switched.state, storage);
  const reloaded = loadPersistedState(storage, BASE_NOW);
  assert.equal(reloaded.recoveredFromMalformed, false);
  assert.equal(reloaded.state.activeMemberId, "mem-lucas");
  assert.equal(reloaded.state.balances["mem-maya"], 7);
  assert.equal(reloaded.state.bookings.length, 1);
  assert.equal(verifyStateInvariants(reloaded.state).valid, true);

  // Malformed JSON recovery
  storage.setItem(STORAGE_KEY, "{broken json");
  const recovered = loadPersistedState(storage, BASE_NOW);
  assert.equal(recovered.recoveredFromMalformed, true);
  assert.equal(recovered.state.balances["mem-maya"], 10);

  // Reset restores initial demo data
  const reset = resetPersistedState(storage, BASE_NOW);
  assert.equal(reset.bookings.length, 0);
  assert.equal(reset.ledger.length, 0);
  assert.equal(reset.balances["mem-maya"], 10);
});

test("14 & 15. Search, category, level, sorting work together and fully booked offers cannot be booked", () => {
  const state = createInitialState(BASE_NOW);
  const filtered = filterAndSortOffers(
    state.offers,
    {
      search: "Maya",
      category: "Programming",
      level: "Intermediate",
      sortBy: "cost_asc",
    },
    BASE_NOW,
  );
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].id, "OFF-101");

  const fullOffer = state.offers.find((o) => o.id === "OFF-113")!;
  assert.equal(getAvailableSlotsCount(fullOffer, BASE_NOW), 0);
  assert.equal(isOfferFullyBooked(fullOffer, BASE_NOW), true);

  const attempt = bookSession(
    state,
    { learnerId: "mem-lucas", offerId: "OFF-113", slotId: "SLOT-113-A" },
    BASE_NOW,
  );
  assert.equal(attempt.ok, false);
});

test("18. Mandatory Roll Number 2601030112 is configured and rendered in Header and Footer without hero duplicate", () => {
  assert.equal(YOUR_ROLL_NUMBER, "2601030112");
  const navbarSrc = fs.readFileSync(path.resolve(process.cwd(), "src/components/Navbar.tsx"), "utf8");
  const homeSrc = fs.readFileSync(path.resolve(process.cwd(), "src/components/HomePage.tsx"), "utf8");
  const footerSrc = fs.readFileSync(path.resolve(process.cwd(), "src/components/Footer.tsx"), "utf8");

  assert.match(navbarSrc, /YOUR_ROLL_NUMBER/);
  assert.match(navbarSrc, /Roll No:\s*\{YOUR_ROLL_NUMBER\}/);
  assert.match(homeSrc, /Peer-to-Peer Skill Exchange/);
  assert.doesNotMatch(homeSrc, /Roll No:/);
  assert.match(footerSrc, /YOUR_ROLL_NUMBER/);
  assert.match(footerSrc, /Developed by Student \| Roll No:\s*\{YOUR_ROLL_NUMBER\}/);
});
