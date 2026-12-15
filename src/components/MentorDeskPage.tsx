import {
  AlertCircle,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Plus,
  Trash2,
  XCircle,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import {
  formatCredits,
  formatDateTime,
  toLocalDateTimeInputValue,
} from "../lib/format";
import { getAvailableSlotsCount, isOfferFullyBooked } from "../lib/skillswapEngine";
import {
  SKILL_CATEGORIES,
  SKILL_LEVELS,
  type CreateOfferInput,
  type Member,
  type SessionDuration,
  type SkillCategory,
  type SkillLevel,
  type SkillSwapState,
} from "../types/skillswap";

interface MentorDeskPageProps {
  state: SkillSwapState;
  activeMember: Member;
  now: Date;
  onCreateOffer: (input: CreateOfferInput) => { ok: boolean; error?: string };
  onCompleteBooking: (bookingId: string) => void;
}

export function MentorDeskPage({
  state,
  activeMember,
  now,
  onCreateOffer,
  onCompleteBooking,
}: MentorDeskPageProps) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<SkillCategory>("Programming");
  const [level, setLevel] = useState<SkillLevel>("Intermediate");
  const [duration, setDuration] = useState<SessionDuration>(60);
  const [creditCost, setCreditCost] = useState<number>(3);
  const [description, setDescription] = useState("");

  const defaultSlotInput = toLocalDateTimeInputValue(
    new Date(now.getTime() + 24 * 60 * 60 * 1000),
  );
  const [slotInput, setSlotInput] = useState(defaultSlotInput);
  const [slotIsos, setSlotIsos] = useState<string[]>([]);
  const [formError, setFormError] = useState<string | null>(null);

  const mentorOffers = state.offers.filter((o) => o.mentorId === activeMember.id);
  const mentorBookings = state.bookings
    .filter((b) => b.mentorId === activeMember.id)
    .sort((a, b) => new Date(a.startIso).getTime() - new Date(b.startIso).getTime());

  function addPresetSlot(hoursFromNow: number) {
    const candidate = new Date(now.getTime() + hoursFromNow * 60 * 60 * 1000);
    candidate.setSeconds(0, 0);
    const iso = candidate.toISOString();
    if (slotIsos.includes(iso)) {
      setFormError("That exact slot time is already in your list.");
      return;
    }
    setSlotIsos((prev) => [...prev, iso]);
    setFormError(null);
  }

  function addCustomSlot() {
    if (!slotInput) {
      setFormError("Choose a date and time before adding a slot.");
      return;
    }
    const parsed = new Date(slotInput);
    if (Number.isNaN(parsed.getTime())) {
      setFormError("Invalid date/time format.");
      return;
    }
    parsed.setSeconds(0, 0);
    const iso = parsed.toISOString();
    if (parsed.getTime() <= now.getTime()) {
      setFormError("Slot must be scheduled in the future.");
      return;
    }
    if (parsed.getTime() > now.getTime() + 7 * 24 * 60 * 60 * 1000) {
      setFormError("Slot must fall within the next 7 days.");
      return;
    }
    if (slotIsos.includes(iso)) {
      setFormError("Duplicate slot time.");
      return;
    }
    setSlotIsos((prev) => [...prev, iso]);
    setFormError(null);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const res = onCreateOffer({
      mentorId: activeMember.id,
      title,
      category,
      level,
      duration,
      creditCost,
      description,
      slotIsos,
    });

    if (!res.ok) {
      setFormError(res.error ?? "Unable to publish skill offer.");
      return;
    }

    setTitle("");
    setDescription("");
    setSlotIsos([]);
    setFormError(null);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Mentor Desk
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Publish new skill offers for {activeMember.name} and verify completed teaching
            sessions to earn credits.
          </p>
        </div>

        <div className="text-left sm:text-right">
          <p className="text-xs font-medium text-slate-500">Published Offers</p>
          <p className="font-mono text-base font-semibold text-slate-900 tabular-nums">
            {mentorOffers.length} active
          </p>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Left: Publish New Offer Form */}
        <section className="lg:col-span-6">
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
          >
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Create New Skill Offer
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                All fields and at least one valid slot within the next 7 days are required.
              </p>
            </div>

            <div>
              <label htmlFor="offer-title" className="block text-xs font-semibold text-slate-700">
                Offer Title
              </label>
              <input
                id="offer-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. FastAPI Backend Testing & Pytest Fixtures"
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="offer-category"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Category
                </label>
                <select
                  id="offer-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as SkillCategory)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                >
                  {SKILL_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="offer-level" className="block text-xs font-semibold text-slate-700">
                  Difficulty Level
                </label>
                <select
                  id="offer-level"
                  value={level}
                  onChange={(e) => setLevel(e.target.value as SkillLevel)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                >
                  {SKILL_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="offer-duration"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Duration
                </label>
                <select
                  id="offer-duration"
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value) as SessionDuration)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                >
                  <option value={30}>30 minutes</option>
                  <option value={60}>60 minutes</option>
                </select>
              </div>

              <div>
                <label htmlFor="offer-cost" className="block text-xs font-semibold text-slate-700">
                  Credit Cost (1–5)
                </label>
                <select
                  id="offer-cost"
                  value={creditCost}
                  onChange={(e) => setCreditCost(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                >
                  {[1, 2, 3, 4, 5].map((c) => (
                    <option key={c} value={c}>
                      {formatCredits(c)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="offer-description"
                className="block text-xs font-semibold text-slate-700"
              >
                Session Description
              </label>
              <textarea
                id="offer-description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what learners will practice, prerequisite comfort, and tangible takeaways..."
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            {/* Future Slots Builder */}
            <div className="border-t border-slate-100 pt-4">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">
                  Future Time Slots (Next 7 Days)
                </label>
                <span className="text-xs text-slate-500 tabular-nums">
                  {slotIsos.length} added
                </span>
              </div>

              <div className="mt-2 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => addPresetSlot(3)}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  +3 hours
                </button>
                <button
                  type="button"
                  onClick={() => addPresetSlot(24)}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  +24 hours
                </button>
                <button
                  type="button"
                  onClick={() => addPresetSlot(48)}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  +48 hours
                </button>
              </div>

              <div className="mt-2.5 flex gap-2">
                <input
                  type="datetime-local"
                  aria-label="Custom future slot date and time"
                  value={slotInput}
                  onChange={(e) => setSlotInput(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={addCustomSlot}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add Slot
                </button>
              </div>

              {slotIsos.length > 0 && (
                <ul className="mt-3 space-y-1.5">
                  {slotIsos.map((iso) => (
                    <li
                      key={iso}
                      className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-800"
                    >
                      <span className="tabular-nums">{formatDateTime(iso)}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setSlotIsos((prev) => prev.filter((existing) => existing !== iso))
                        }
                        aria-label={`Remove slot ${formatDateTime(iso)}`}
                        className="text-slate-400 hover:text-rose-600 p-0.5"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{formError}</span>
              </div>
            )}

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
            >
              <CalendarPlus className="h-4 w-4" aria-hidden="true" />
              Publish Offer to Marketplace
            </button>
          </form>
        </section>

        {/* Right: Incoming Mentor Bookings & Published Catalog */}
        <section className="lg:col-span-6 space-y-8">
          {/* Scheduled Sessions to Teach */}
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Bookings for Your Offers ({mentorBookings.length})
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Sorted by scheduled start time. Credits are earned once after the session start time
              passes.
            </p>

            {mentorBookings.length === 0 ? (
              <div className="mt-4 rounded-xl border border-slate-200 bg-white p-8 text-center">
                <Clock className="mx-auto h-7 w-7 text-slate-400" aria-hidden="true" />
                <p className="mt-2 text-sm font-semibold text-slate-900">
                  No learner bookings yet
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Switch to another demo student in the header and book one of {activeMember.name}
                  &apos;s offers to see it appear here.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {mentorBookings.map((booking) => {
                  const hasStarted = now.getTime() >= new Date(booking.startIso).getTime();

                  return (
                    <div
                      key={booking.id}
                      className="rounded-xl border border-slate-200 bg-white p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs text-slate-500">
                            <span className="font-mono font-semibold text-slate-700">
                              {booking.id}
                            </span>{" "}
                            · Learner: {booking.learnerName}
                          </p>
                          <h3 className="mt-1 font-display text-sm font-semibold text-slate-900">
                            {booking.offerTitle}
                          </h3>
                          <p className="mt-1 text-xs text-slate-600 tabular-nums">
                            {formatDateTime(booking.startIso)} · {booking.duration} min ·{" "}
                            <span className="font-mono font-semibold text-indigo-700">
                              {formatCredits(booking.creditCost)}
                            </span>
                          </p>
                        </div>

                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                            booking.status === "Completed"
                              ? "text-emerald-700"
                              : booking.status === "Cancelled"
                                ? "text-rose-700"
                                : "text-indigo-700"
                          }`}
                        >
                          {booking.status === "Completed" ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : booking.status === "Cancelled" ? (
                            <XCircle className="h-3.5 w-3.5" />
                          ) : (
                            <Clock className="h-3.5 w-3.5" />
                          )}
                          {booking.status}
                        </span>
                      </div>

                      {booking.status === "Booked" && (
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                          <span className="text-xs text-slate-500">
                            {hasStarted
                              ? "Start time reached—ready to verify completion."
                              : "Scheduled in future (early completion blocked)."}
                          </span>
                          <button
                            type="button"
                            onClick={() => onCompleteBooking(booking.id)}
                            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                              hasStarted
                                ? "bg-emerald-600 text-white hover:bg-emerald-700"
                                : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                            }`}
                          >
                            Mark Completed (+{booking.creditCost} cr)
                          </button>
                        </div>
                      )}

                      {booking.status === "Completed" && (
                        <p className="mt-2 text-xs font-medium text-emerald-700">
                          Credited {formatCredits(booking.creditCost)} to your wallet.
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Mentor's Published Offers */}
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Your Published Offers ({mentorOffers.length})
            </h2>
            {mentorOffers.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">
                You have not published any offers yet.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {mentorOffers.map((offer) => {
                  const openSlots = getAvailableSlotsCount(offer, now);
                  const fullyBooked = isOfferFullyBooked(offer, now);
                  return (
                    <div
                      key={offer.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {offer.title}
                        </p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {offer.category} · {offer.level} · {formatCredits(offer.creditCost)}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-semibold shrink-0 tabular-nums ${
                          fullyBooked ? "text-rose-700" : "text-emerald-700"
                        }`}
                      >
                        {fullyBooked ? "Fully Booked" : `${openSlots} open`}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
