import { useCallback, useEffect, useMemo, useState } from "react";
import { Footer } from "./components/Footer";
import { HomePage } from "./components/HomePage";
import { MarketplacePage } from "./components/MarketplacePage";
import { MentorDeskPage } from "./components/MentorDeskPage";
import { Navbar } from "./components/Navbar";
import { SessionsPage } from "./components/SessionsPage";
import { ConfirmDialog } from "./components/ui/ConfirmDialog";
import { ToastContainer, type ToastMessage } from "./components/ui/ToastContainer";
import { WalletPage } from "./components/WalletPage";
import { formatCredits } from "./lib/format";
import {
  bookSession,
  cancelBooking,
  completeBooking,
  createOffer,
  rateBooking,
  switchActiveMember,
} from "./lib/skillswapEngine";
import { loadPersistedState, resetPersistedState, savePersistedState } from "./lib/storage";
import type {
  AppModule,
  CreateOfferInput,
  MarketplaceFilters,
  SkillCategory,
  SkillSwapState,
} from "./types/skillswap";

export default function App() {
  const [initialLoad] = useState(() => loadPersistedState());
  const [state, setState] = useState<SkillSwapState>(initialLoad.state);
  const [activeModule, setActiveModule] = useState<AppModule>("home");
  const [demoOffsetHours, setDemoOffsetHours] = useState<number>(0);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null);
  const [marketplaceFilters, setMarketplaceFilters] = useState<MarketplaceFilters>({
    search: "",
    category: "All",
    level: "All",
    sortBy: "rating_desc",
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback(
    (variant: ToastMessage["variant"], title: string, description?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, variant, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    [],
  );

  useEffect(() => {
    if (initialLoad.recoveredFromMalformed) {
      pushToast(
        "info",
        "Recovered from corrupted local storage",
        "Saved demo data was malformed, so SkillSwap restored clean defaults.",
      );
    }
  }, [initialLoad.recoveredFromMalformed, pushToast]);

  useEffect(() => {
    savePersistedState(state);
  }, [state]);

  const effectiveNow = useMemo(
    () => new Date(Date.now() + demoOffsetHours * 60 * 60 * 1000),
    [demoOffsetHours, state],
  );

  const activeMember = useMemo(
    () => state.members.find((m) => m.id === state.activeMemberId) ?? state.members[0],
    [state.members, state.activeMemberId],
  );

  function handleNavigate(module: AppModule) {
    setActiveModule(module);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleSwitchMember(memberId: string) {
    const res = switchActiveMember(state, memberId);
    if (!res.ok) {
      pushToast("error", "Could not switch member", res.error);
      return;
    }
    setState(res.state);
    const nextMember = res.state.members.find((m) => m.id === memberId);
    if (nextMember) {
      pushToast(
        "info",
        `Switched to ${nextMember.name}`,
        `Available balance: ${formatCredits(res.state.balances[nextMember.id] ?? 0)}.`,
      );
    }
  }

  function handleBookSlot(offerId: string, slotId: string) {
    const res = bookSession(
      state,
      { learnerId: activeMember.id, offerId, slotId },
      effectiveNow,
    );
    if (!res.ok) {
      pushToast("error", "Booking blocked", res.error);
      return { ok: false, error: res.error };
    }
    setState(res.state);
    pushToast(
      "success",
      `Session booked (${res.booking.id})`,
      `Reserved "${res.booking.offerTitle}" for ${formatCredits(res.booking.creditCost)}.`,
    );
    return { ok: true };
  }

  function handleCancelBooking(bookingId: string) {
    const res = cancelBooking(
      state,
      { bookingId, actorMemberId: activeMember.id },
      effectiveNow,
    );
    if (!res.ok) {
      pushToast("error", "Cancellation blocked", res.error);
      return;
    }
    setState(res.state);
    pushToast(
      "success",
      "Session cancelled",
      `Slot released and ${formatCredits(res.refundAmount)} refunded to your wallet.`,
    );
  }

  function handleCompleteBooking(bookingId: string) {
    const res = completeBooking(
      state,
      { bookingId, actorMemberId: activeMember.id },
      effectiveNow,
    );
    if (!res.ok) {
      pushToast("error", "Completion blocked", res.error);
      return;
    }
    setState(res.state);
    pushToast(
      "success",
      "Session marked completed",
      `Earned ${formatCredits(res.earnedCredits)} in your Credit Wallet.`,
    );
  }

  function handleRateBooking(bookingId: string, rating: number, reviewText: string) {
    const res = rateBooking(
      state,
      { bookingId, learnerId: activeMember.id, rating, reviewText },
      effectiveNow,
    );
    if (!res.ok) {
      pushToast("error", "Rating rejected", res.error);
      return { ok: false, error: res.error };
    }
    setState(res.state);
    pushToast(
      "success",
      "Thank you for rating",
      `Updated offer average rating to ${res.newAverageRating.toFixed(1)}/5.`,
    );
    return { ok: true };
  }

  function handleCreateOffer(input: CreateOfferInput) {
    const res = createOffer(state, input, effectiveNow);
    if (!res.ok) {
      pushToast("error", "Could not publish offer", res.error);
      return { ok: false, error: res.error };
    }
    setState(res.state);
    pushToast(
      "success",
      "Offer published to Marketplace",
      `"${res.offer.title}" is now bookable with ${res.offer.slots.length} open slots.`,
    );
    return { ok: true };
  }

  function handleResetConfirm() {
    const fresh = resetPersistedState(undefined, new Date());
    setState(fresh);
    setDemoOffsetHours(0);
    setSelectedOfferId(null);
    setMarketplaceFilters({
      search: "",
      category: "All",
      level: "All",
      sortBy: "rating_desc",
    });
    setResetDialogOpen(false);
    pushToast(
      "success",
      "Demo data restored",
      "All 6 students have 10 credits and initial seeded offers are active.",
    );
  }

  function handleSelectCategoryInMarketplace(category: SkillCategory) {
    setMarketplaceFilters({
      search: "",
      category,
      level: "All",
      sortBy: "rating_desc",
    });
    setSelectedOfferId(null);
    handleNavigate("marketplace");
  }

  function handleSelectOfferInMarketplace(offerId: string) {
    setSelectedOfferId(offerId);
    handleNavigate("marketplace");
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar
        activeModule={activeModule}
        onNavigate={handleNavigate}
        members={state.members}
        activeMember={activeMember}
        balances={state.balances}
        onSwitchMember={handleSwitchMember}
      />

      {demoOffsetHours > 0 && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-900">
          Demo Clock shifted forward by +{demoOffsetHours} hours for testing post-start
          completions and late cancellations.{" "}
          <button
            type="button"
            onClick={() => setDemoOffsetHours(0)}
            className="underline font-semibold ml-1"
          >
            Return to live clock
          </button>
        </div>
      )}

      <main className="flex-1">
        {activeModule === "home" && (
          <HomePage
            state={state}
            activeMember={activeMember}
            now={effectiveNow}
            onNavigate={handleNavigate}
            onSelectCategoryInMarketplace={handleSelectCategoryInMarketplace}
            onSelectOfferInMarketplace={handleSelectOfferInMarketplace}
          />
        )}

        {activeModule === "marketplace" && (
          <MarketplacePage
            state={state}
            activeMember={activeMember}
            now={effectiveNow}
            filters={marketplaceFilters}
            onFiltersChange={setMarketplaceFilters}
            selectedOfferId={selectedOfferId}
            onSelectOfferId={setSelectedOfferId}
            onBookSlot={handleBookSlot}
          />
        )}

        {activeModule === "wallet" && (
          <WalletPage state={state} activeMember={activeMember} onNavigate={handleNavigate} />
        )}

        {activeModule === "sessions" && (
          <SessionsPage
            state={state}
            activeMember={activeMember}
            now={effectiveNow}
            onNavigate={handleNavigate}
            onCancelBooking={handleCancelBooking}
            onRateBooking={handleRateBooking}
          />
        )}

        {activeModule === "mentor" && (
          <MentorDeskPage
            state={state}
            activeMember={activeMember}
            now={effectiveNow}
            onCreateOffer={handleCreateOffer}
            onCompleteBooking={handleCompleteBooking}
          />
        )}
      </main>

      <Footer
        onNavigate={handleNavigate}
        onRequestReset={() => setResetDialogOpen(true)}
        demoOffsetHours={demoOffsetHours}
        onChangeDemoOffset={(hours) => {
          setDemoOffsetHours(hours);
          pushToast(
            "info",
            hours === 0 ? "Demo clock set to live time" : `Demo clock shifted +${hours}h`,
            "Time-dependent booking, cancellation, and completion checks now use this clock.",
          );
        }}
      />

      <ConfirmDialog
        open={resetDialogOpen}
        title="Reset Demo Data?"
        description="This clears all bookings, custom offers, ratings, and ledger transactions in this browser profile and restores the initial 10-credit demo state."
        confirmLabel="Reset Demo Data"
        cancelLabel="Cancel"
        tone="danger"
        onConfirm={handleResetConfirm}
        onCancel={() => setResetDialogOpen(false)}
      />

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
