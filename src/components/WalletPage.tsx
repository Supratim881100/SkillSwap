import { ArrowDownLeft, ArrowUpRight, CheckCircle2, Coins, RotateCcw } from "lucide-react";
import { useState } from "react";
import { INITIAL_CREDITS } from "../config";
import { formatCredits, formatDateTime, formatSignedCredits } from "../lib/format";
import { computeMemberBalance } from "../lib/skillswapEngine";
import type { AppModule, LedgerEntryType, Member, SkillSwapState } from "../types/skillswap";

interface WalletPageProps {
  state: SkillSwapState;
  activeMember: Member;
  onNavigate: (module: AppModule) => void;
}

const ENTRY_LABELS: Record<LedgerEntryType, string> = {
  booking_debit: "Session Booking",
  cancellation_refund: "Cancellation Refund",
  mentor_earning: "Mentor Earning",
};

export function WalletPage({ state, activeMember, onNavigate }: WalletPageProps) {
  const [filterType, setFilterType] = useState<LedgerEntryType | "All">("All");

  const memberEntries = state.ledger.filter((e) => e.memberId === activeMember.id);
  const filteredEntries =
    filterType === "All"
      ? memberEntries
      : memberEntries.filter((e) => e.type === filterType);

  const totalDebits = memberEntries
    .filter((e) => e.type === "booking_debit")
    .reduce((sum, e) => sum + e.amount, 0);

  const totalRefunds = memberEntries
    .filter((e) => e.type === "cancellation_refund")
    .reduce((sum, e) => sum + e.amount, 0);

  const totalEarnings = memberEntries
    .filter((e) => e.type === "mentor_earning")
    .reduce((sum, e) => sum + e.amount, 0);

  const ledgerSum = memberEntries.reduce((sum, e) => sum + e.amount, 0);
  const computedBalance = computeMemberBalance(state.ledger, activeMember.id);
  const storedBalance = state.balances[activeMember.id] ?? INITIAL_CREDITS;
  const isReconciled = computedBalance === storedBalance && storedBalance >= 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Credit Wallet
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Complete time-credit ledger and balance reconciliation for {activeMember.name}.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 text-xs font-medium text-emerald-700">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          <span>
            {isReconciled
              ? `Ledger verified: ${INITIAL_CREDITS} + (${ledgerSum >= 0 ? `+${ledgerSum}` : ledgerSum}) = ${storedBalance} credits`
              : "Reconciliation alert"}
          </span>
        </div>
      </div>

      {/* Balance Summary Row */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-5">
          <p className="text-xs font-medium text-indigo-900">Current Credit Balance</p>
          <p className="mt-2 font-display text-3xl font-bold text-indigo-700 tabular-nums">
            {formatCredits(storedBalance)}
          </p>
          <p className="mt-1 text-xs text-indigo-900/75 tabular-nums">
            Starting grant: {INITIAL_CREDITS} credits
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Spent on Bookings</p>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {formatSignedCredits(totalDebits)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Debited at reservation</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Cancellation Refunds</p>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {formatSignedCredits(totalRefunds)}
          </p>
          <p className="mt-1 text-xs text-slate-500">100% (2h+) or ⌊cost ÷ 2⌋</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Mentor Earnings</p>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {formatSignedCredits(totalEarnings)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Credited after completion</p>
        </div>
      </div>

      {/* Ledger Controls */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-display text-lg font-semibold text-slate-900">
          Transaction Ledger ({filteredEntries.length})
        </h2>

        <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-slate-100 p-1">
          {(
            [
              { id: "All", label: "All Entries" },
              { id: "booking_debit", label: "Debits" },
              { id: "cancellation_refund", label: "Refunds" },
              { id: "mentor_earning", label: "Earnings" },
            ] as const
          ).map((tab) => {
            const active = filterType === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterType(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Ledger Table */}
      {filteredEntries.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <Coins className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
          <h3 className="mt-3 font-display text-lg font-semibold text-slate-900">
            No credit transactions yet
          </h3>
          <p className="mt-1 text-sm text-slate-600 max-w-md mx-auto">
            {activeMember.name} still holds their full {INITIAL_CREDITS}-credit starting balance.
            Book a session in the Marketplace or teach a session from Mentor Desk to record your
            first ledger entry.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate("marketplace")}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
            >
              Explore Marketplace
            </button>
            <button
              type="button"
              onClick={() => onNavigate("mentor")}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
            >
              Open Mentor Desk
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3">Booking ID</th>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredEntries.map((entry) => {
                  const isPositive = entry.amount > 0;
                  return (
                    <tr key={entry.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-800">
                          {entry.type === "booking_debit" ? (
                            <ArrowUpRight className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
                          ) : entry.type === "cancellation_refund" ? (
                            <RotateCcw className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                          ) : (
                            <ArrowDownLeft
                              className="h-3.5 w-3.5 text-emerald-600"
                              aria-hidden="true"
                            />
                          )}
                          {ENTRY_LABELS[entry.type]}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-slate-700">{entry.description}</td>
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-600 whitespace-nowrap">
                        {entry.bookingId}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap tabular-nums">
                        {formatDateTime(entry.timestamp)}
                      </td>
                      <td
                        className={`px-4 py-3.5 text-right font-mono text-sm font-semibold whitespace-nowrap tabular-nums ${
                          isPositive ? "text-emerald-700" : "text-rose-700"
                        }`}
                      >
                        {formatSignedCredits(entry.amount)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
