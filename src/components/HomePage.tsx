import { ArrowRight, BookOpen, CalendarCheck, Coins, GraduationCap, ShieldCheck, Star } from "lucide-react";
import { useState } from "react";
import heroCollabImg from "../assets/images/hero_skillswap_collab_1797325989282.jpg";
import { INITIAL_CREDITS } from "../config";
import { formatCredits } from "../lib/format";
import { getAvailableSlotsCount, isOfferFullyBooked } from "../lib/skillswapEngine";
import {
  SKILL_CATEGORIES,
  type AppModule,
  type Member,
  type SkillCategory,
  type SkillOffer,
  type SkillSwapState,
} from "../types/skillswap";
import { MemberAvatar } from "./ui/MemberAvatar";

interface HomePageProps {
  state: SkillSwapState;
  activeMember: Member;
  now: Date;
  onNavigate: (module: AppModule) => void;
  onSelectCategoryInMarketplace: (category: SkillCategory) => void;
  onSelectOfferInMarketplace: (offerId: string) => void;
}

export function HomePage({
  state,
  activeMember,
  now,
  onNavigate,
  onSelectCategoryInMarketplace,
  onSelectOfferInMarketplace,
}: HomePageProps) {
  const [heroImgError, setHeroImgError] = useState(false);

  const memberBalance = state.balances[activeMember.id] ?? INITIAL_CREDITS;
  const openOffersCount = state.offers.filter((o) => !isOfferFullyBooked(o, now)).length;
  const totalOpenSlots = state.offers.reduce(
    (sum, o) => sum + getAvailableSlotsCount(o, now),
    0,
  );
  const memberActiveSessions = state.bookings.filter(
    (b) =>
      b.status === "Booked" &&
      (b.learnerId === activeMember.id || b.mentorId === activeMember.id),
  ).length;

  const featuredOffers: SkillOffer[] = [...state.offers]
    .filter((o) => !isOfferFullyBooked(o, now))
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 6);

  const featuredMentors = state.members.slice(0, 4);

  return (
    <div className="space-y-16 pb-8">
      {/* Hero Section */}
      <section className="pt-8 sm:pt-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-stretch">
            <div className="flex flex-col justify-center lg:col-span-6 lg:pr-4">
              <p className="text-sm font-medium text-indigo-700">
                Peer-to-Peer Skill Exchange
              </p>

              <h1 className="mt-4 font-display text-[clamp(2.25rem,4vw,3.5rem)] font-bold leading-[1.1] tracking-tight text-slate-900 text-balance">
                Your Skills Are Worth Something.
              </h1>

              <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Teach What You Know. Learn What You Love. Swap 30- and 60-minute peer mentoring
                sessions across programming, design, languages, and academics using transparent
                time credits—no money required.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate("marketplace")}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 transition-colors whitespace-nowrap shrink-0"
                >
                  Explore Skills
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("mentor")}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 transition-colors whitespace-nowrap shrink-0"
                >
                  Start Teaching
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-64 sm:h-80 lg:h-full min-h-[320px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                {!heroImgError ? (
                  <img
                    src={heroCollabImg}
                    alt="Two college peers collaborating over laptops and design sketches in a sunlit studio"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-indigo-50 via-slate-50 to-slate-100 p-8 text-center">
                    <GraduationCap className="h-10 w-10 text-indigo-600" aria-hidden="true" />
                    <p className="mt-3 font-display text-lg font-semibold text-slate-900">
                      Peer Mentoring Studio
                    </p>
                    <p className="mt-1 text-sm text-slate-600">
                      10 starting credits for every student member
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 4-column summary strip directly below hero split */}
          <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <button
              type="button"
              onClick={() => onNavigate("wallet")}
              className="rounded-xl border border-slate-200 bg-white p-5 text-left hover:border-indigo-300 transition-colors"
            >
              <p className="text-xs font-medium text-slate-500">
                {activeMember.name}&apos;s Balance
              </p>
              <p className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
                {formatCredits(memberBalance)}
              </p>
              <p className="mt-1 text-xs text-indigo-700 font-medium">Open Credit Wallet →</p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate("marketplace")}
              className="rounded-xl border border-slate-200 bg-white p-5 text-left hover:border-indigo-300 transition-colors"
            >
              <p className="text-xs font-medium text-slate-500">Bookable Offers</p>
              <p className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
                {openOffersCount} of {state.offers.length}
              </p>
              <p className="mt-1 text-xs text-slate-600">Across 6 disciplines</p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate("marketplace")}
              className="rounded-xl border border-slate-200 bg-white p-5 text-left hover:border-indigo-300 transition-colors"
            >
              <p className="text-xs font-medium text-slate-500">Open Future Slots</p>
              <p className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
                {totalOpenSlots}
              </p>
              <p className="mt-1 text-xs text-slate-600">Within the next 7 days</p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate("sessions")}
              className="rounded-xl border border-slate-200 bg-white p-5 text-left hover:border-indigo-300 transition-colors"
            >
              <p className="text-xs font-medium text-slate-500">Active Sessions</p>
              <p className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
                {memberActiveSessions}
              </p>
              <p className="mt-1 text-xs text-indigo-700 font-medium">View My Sessions →</p>
            </button>
          </div>
        </div>
      </section>

      {/* Time-Credit Exchange Mechanism */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-10">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              How the Time-Credit Exchange Works
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
              Every balance is strictly derived from 10 initial credits plus signed ledger entries.
              No hidden fees, negative balances, or duplicate payouts.
            </p>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            <div className="border-t border-slate-200 pt-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-indigo-700">01</span>
                <Coins className="h-5 w-5 text-indigo-600" aria-hidden="true" />
              </div>
              <h3 className="mt-3 font-display text-lg font-semibold text-slate-900">
                Start with 10 Credits
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Every student member begins with 10 credits. Book 30- or 60-minute sessions priced
                between 1 and 5 credits depending on depth and duration.
              </p>
            </div>

            <div className="border-t border-slate-200 pt-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-indigo-700">02</span>
                <CalendarCheck className="h-5 w-5 text-indigo-600" aria-hidden="true" />
              </div>
              <h3 className="mt-3 font-display text-lg font-semibold text-slate-900">
                Reserve & Fair Refunds
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Booking reserves the slot and debits credits immediately. Cancel 2+ hours early for
                a 100% refund, or under 2 hours for a 50% refund rounded down.
              </p>
            </div>

            <div className="border-t border-slate-200 pt-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-indigo-700">03</span>
                <ShieldCheck className="h-5 w-5 text-indigo-600" aria-hidden="true" />
              </div>
              <h3 className="mt-3 font-display text-lg font-semibold text-slate-900">
                Teach & Earn on Completion
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Mentors publish offers from Mentor Desk and receive credits exactly once after the
                session start time passes and completion is confirmed.
              </p>
            </div>
          </div>

          <div className="mt-8 grid gap-4 border-t border-slate-100 pt-6 sm:grid-cols-3 text-sm">
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3">
              <span className="text-slate-600">Balance Formula</span>
              <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                10 + Σ Ledger
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3">
              <span className="text-slate-600">Active Booking Cap</span>
              <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                Max 3 Booked
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3">
              <span className="text-slate-600">Early vs Late Cancel</span>
              <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                100% / ⌊cost ÷ 2⌋
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Categories */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
              Popular Categories
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Choose a discipline to jump straight into filtered marketplace offers.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("marketplace")}
            className="text-sm font-semibold text-indigo-700 hover:text-indigo-800 whitespace-nowrap self-start sm:self-auto"
          >
            Browse all {state.offers.length} offers →
          </button>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SKILL_CATEGORIES.map((category) => {
            const catOffers = state.offers.filter((o) => o.category === category);
            const openSlots = catOffers.reduce(
              (sum, o) => sum + getAvailableSlotsCount(o, now),
              0,
            );
            return (
              <button
                key={category}
                type="button"
                onClick={() => onSelectCategoryInMarketplace(category)}
                className="group flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5 text-left hover:border-indigo-300 transition-colors"
              >
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900 group-hover:text-indigo-700 transition-colors">
                    {category}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 tabular-nums">
                    {catOffers.length} {catOffers.length === 1 ? "offer" : "offers"}
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    {openSlots} open slots
                  </p>
                </div>
                <ArrowRight
                  className="h-4 w-4 text-slate-400 group-hover:text-indigo-600 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>
      </section>

      {/* Featured Mentors */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Featured Student Mentors
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Learn directly from peers actively teaching across campus cohorts.
          </p>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featuredMentors.map((mentor) => {
            const mentorOffers = state.offers.filter((o) => o.mentorId === mentor.id);
            const avgRating =
              mentorOffers.length > 0
                ? (
                    mentorOffers.reduce((sum, o) => sum + o.rating, 0) / mentorOffers.length
                  ).toFixed(1)
                : "5.0";
            return (
              <div
                key={mentor.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
              >
                <div>
                  <div className="flex items-center gap-3">
                    <MemberAvatar member={mentor} size="lg" />
                    <div className="min-w-0">
                      <h3 className="font-display text-sm font-semibold text-slate-900 truncate">
                        {mentor.name}
                      </h3>
                      <p className="text-xs text-slate-500 truncate">{mentor.major}</p>
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-slate-600 leading-relaxed">{mentor.bio}</p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-600 tabular-nums">
                  <span>{mentorOffers.length} active offers</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                    {avgRating}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Featured Skill Offers */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
              Featured Skill Sessions
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Highest-rated sessions with open time slots this week.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("marketplace")}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-700 hover:text-indigo-800 whitespace-nowrap self-start sm:self-auto"
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            Open Marketplace
          </button>
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {featuredOffers.map((offer) => {
            const openCount = getAvailableSlotsCount(offer, now);
            const mentor = state.members.find((m) => m.id === offer.mentorId);
            return (
              <div
                key={offer.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 hover:border-slate-300 transition-colors"
              >
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    {offer.category}
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    {offer.level}
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    <span className="tabular-nums">{offer.duration} min</span>
                  </p>

                  <h3 className="mt-2 font-display text-lg font-semibold text-slate-900 leading-snug">
                    {offer.title}
                  </h3>

                  <p className="mt-2 text-sm text-slate-600 leading-relaxed line-clamp-2">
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
                      <p className="text-xs text-slate-500 tabular-nums">
                        {openCount} {openCount === 1 ? "slot" : "slots"} open
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectOfferInMarketplace(offer.id)}
                    className="mt-4 w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-indigo-600 hover:border-indigo-600 hover:text-white focus-visible:outline-2 focus-visible:outline-indigo-600 transition-colors"
                  >
                    Inspect & Book
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
