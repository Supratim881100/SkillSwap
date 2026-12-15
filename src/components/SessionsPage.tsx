import { Calendar, CheckCircle2, Clock, Star, XCircle } from "lucide-react";
import { useState } from "react";
import { MAX_ACTIVE_BOOKINGS } from "../config";
import { formatCredits, formatDateTime } from "../lib/format";
import { getBookingRefundPreview } from "../lib/skillswapEngine";
import type {
  AppModule,
  Booking,
  BookingStatus,
  Member,
  SkillSwapState,
} from "../types/skillswap";
import { ConfirmDialog } from "./ui/ConfirmDialog";

interface SessionsPageProps {
  state: SkillSwapState;
  activeMember: Member;
  now: Date;
  onNavigate: (module: AppModule) => void;
  onCancelBooking: (bookingId: string) => void;
  onRateBooking: (
    bookingId: string,
    rating: number,
    reviewText: string,
  ) => { ok: boolean; error?: string };
}

export function SessionsPage({
  state,
  activeMember,
  now,
  onNavigate,
  onCancelBooking,
  onRateBooking,
}: SessionsPageProps) {
  const [statusFilter, setStatusFilter] = useState<BookingStatus | "All">("All");
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [ratingTargetId, setRatingTargetId] = useState<string | null>(null);
  const [selectedStars, setSelectedStars] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState<string>("");
  const [ratingError, setRatingError] = useState<string | null>(null);

  const memberBookings = state.bookings
    .filter((b) => b.learnerId === activeMember.id)
    .sort((a, b) => new Date(a.startIso).getTime() - new Date(b.startIso).getTime());

  const activeCount = memberBookings.filter((b) => b.status === "Booked").length;
  const filteredBookings =
    statusFilter === "All"
      ? memberBookings
      : memberBookings.filter((b) => b.status === statusFilter);

  const cancelPreview = cancelTarget ? getBookingRefundPreview(cancelTarget, now) : null;

  function submitRating(bookingId: string) {
    const res = onRateBooking(bookingId, selectedStars, reviewComment);
    if (!res.ok) {
      setRatingError(res.error ?? "Unable to submit rating.");
      return;
    }
    setRatingTargetId(null);
    setReviewComment("");
    setSelectedStars(5);
    setRatingError(null);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            My Sessions
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage upcoming bookings, apply fair cancellation refunds, and rate completed mentoring
            sessions.
          </p>
        </div>

        <div className="text-left sm:text-right">
          <p className="text-xs font-medium text-slate-500">Active Booking Limit</p>
          <p className="font-mono text-base font-semibold text-slate-900 tabular-nums">
            {activeCount} / {MAX_ACTIVE_BOOKINGS} Booked
          </p>
        </div>
      </div>

      {/* Status Filter Bar */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-slate-100 p-1">
          {(["All", "Booked", "Completed", "Cancelled"] as const).map((status) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {status}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onNavigate("marketplace")}
          className="text-sm font-semibold text-indigo-700 hover:text-indigo-800 whitespace-nowrap"
        >
          Book another skill →
        </button>
      </div>

      {/* Sessions List */}
      {filteredBookings.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <Calendar className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
          <h2 className="mt-3 font-display text-lg font-semibold text-slate-900">
            {statusFilter === "All"
              ? `No sessions booked for ${activeMember.name}`
              : `No ${statusFilter.toLowerCase()} sessions`}
          </h2>
          <p className="mt-1 text-sm text-slate-600 max-w-md mx-auto">
            Visit the Skill Marketplace to reserve an upcoming 30- or 60-minute peer mentoring
            slot.
          </p>
          <button
            type="button"
            onClick={() => onNavigate("marketplace")}
            className="mt-5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
          >
            Explore Skill Marketplace
          </button>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {filteredBookings.map((booking) => {
            const preview = getBookingRefundPreview(booking, now);
            const isRatingOpen = ratingTargetId === booking.id;

            return (
              <article
                key={booking.id}
                className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-slate-800">{booking.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>{booking.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{booking.duration} min</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono font-medium text-indigo-700 tabular-nums">
                        {formatCredits(booking.creditCost)}
                      </span>
                    </div>

                    <h2 className="font-display text-lg font-semibold text-slate-900">
                      {booking.offerTitle}
                    </h2>

                    <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600">
                      <span>Mentor: {booking.mentorName}</span>
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Clock className="h-4 w-4 text-slate-400" aria-hidden="true" />
                        {formatDateTime(booking.startIso)}
                      </span>
                    </div>
                  </div>

                  {/* Status + Actions */}
                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <span
                      className={`inline-flex items-center gap-1.5 text-sm font-semibold ${
                        booking.status === "Completed"
                          ? "text-emerald-700"
                          : booking.status === "Cancelled"
                            ? "text-rose-700"
                            : "text-indigo-700"
                      }`}
                    >
                      {booking.status === "Completed" ? (
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      ) : booking.status === "Cancelled" ? (
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Clock className="h-4 w-4" aria-hidden="true" />
                      )}
                      {booking.status}
                    </span>

                    {booking.status === "Booked" && (
                      <button
                        type="button"
                        onClick={() => setCancelTarget(booking)}
                        className="rounded-lg border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 transition-colors whitespace-nowrap"
                      >
                        {preview.canCancel
                          ? `Cancel (Refund ${preview.refundAmount} cr)`
                          : "Cancel Session"}
                      </button>
                    )}

                    {booking.status === "Completed" && !booking.rated && (
                      <button
                        type="button"
                        onClick={() => {
                          setRatingTargetId(isRatingOpen ? null : booking.id);
                          setRatingError(null);
                        }}
                        className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors whitespace-nowrap"
                      >
                        Rate Session
                      </button>
                    )}

                    {booking.status === "Completed" && booking.rated && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 tabular-nums">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        Rated {booking.rating}/5
                      </span>
                    )}
                  </div>
                </div>

                {booking.status === "Booked" && !preview.canCancel && (
                  <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-500">
                    Session has passed its scheduled start time and can no longer be cancelled.
                    Waiting for {booking.mentorName} to confirm completion from Mentor Desk.
                  </p>
                )}

                {booking.status === "Cancelled" && (
                  <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-600 tabular-nums">
                    Cancelled · Refunded {formatCredits(booking.refundAmount)}. The reserved time
                    slot was released back to the marketplace.
                  </p>
                )}

                {isRatingOpen && (
                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <p className="text-xs font-semibold text-slate-900">
                      Rate your session with {booking.mentorName} (1 to 5 stars)
                    </p>
                    <div className="mt-2 flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setSelectedStars(star)}
                          aria-label={`Rate ${star} out of 5`}
                          className={`rounded-md border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                            selectedStars >= star
                              ? "border-amber-300 bg-amber-50 text-amber-900"
                              : "border-slate-200 bg-white text-slate-500"
                          }`}
                        >
                          {star} ★
                        </button>
                      ))}
                    </div>

                    <textarea
                      rows={2}
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="Optional note on clarity, examples, or pacing..."
                      className="mt-3 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
                    />

                    {ratingError && (
                      <p className="mt-2 text-xs font-medium text-rose-700">{ratingError}</p>
                    )}

                    <div className="mt-3 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => submitRating(booking.id)}
                        className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                      >
                        Submit Rating
                      </button>
                      <button
                        type="button"
                        onClick={() => setRatingTargetId(null)}
                        className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Cancel Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title={
          cancelPreview?.canCancel ? "Cancel Booked Session?" : "Cancellation Unavailable"
        }
        description={
          cancelTarget && cancelPreview
            ? cancelPreview.canCancel
              ? `Cancelling "${cancelTarget.offerTitle}" (${cancelTarget.id}) will release the slot and refund ${formatCredits(
                  cancelPreview.refundAmount,
                )} under our policy: ${cancelPreview.policyLabel}.`
              : cancelPreview.reason ?? "This session cannot be cancelled."
            : ""
        }
        confirmLabel={
          cancelPreview?.canCancel
            ? `Confirm Cancel & Refund ${cancelPreview.refundAmount} cr`
            : "Acknowledge"
        }
        cancelLabel="Keep Session"
        tone={cancelPreview?.canCancel ? "danger" : "primary"}
        onCancel={() => setCancelTarget(null)}
        onConfirm={() => {
          if (cancelTarget) {
            onCancelBooking(cancelTarget.id);
          }
          setCancelTarget(null);
        }}
      />
    </div>
  );
}
