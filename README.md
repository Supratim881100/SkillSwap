# SkillSwap — Teach What You Know. Learn What You Love.

SkillSwap is a client-side peer-to-peer student skill exchange web application powered by a transparent time-credit economy. Students can switch between demo profiles, browse 30- and 60-minute peer mentoring sessions, reserve upcoming 7-day slots, track every credit transaction in a reconciled ledger, manage cancellations and ratings, and publish new mentoring offers from Mentor Desk.

## Project Structure

```text
├── index.html                      # Document entry, SEO meta tags, Google Fonts
├── metadata.json                   # Application manifest metadata
├── package.json                    # Scripts and dependencies
├── src/
│   ├── config.ts                   # App constants including YOUR_ROLL_NUMBER
│   ├── index.css                   # Tailwind CSS v4 setup & typography tokens
│   ├── main.tsx                    # React DOM entry point
│   ├── App.tsx                     # Root module router, state & toast coordination
│   ├── types/skillswap.ts          # Domain interfaces & strict union types
│   ├── data/seedData.ts            # 6 demo student members & 13 seeded offers
│   ├── lib/
│   │   ├── skillswapEngine.ts      # Pure booking, refund, completion, rating & ledger logic
│   │   ├── storage.ts              # Versioned localStorage persistence & recovery
│   │   └── format.ts               # Date, credit, and input formatting helpers
│   ├── components/
│   │   ├── Navbar.tsx              # 3-zone header with module nav & member switcher
│   │   ├── Footer.tsx              # Attribution, Demo Clock, and Reset Demo Data
│   │   ├── HomePage.tsx            # Landing page, hero, time-credit explainer, categories
│   │   ├── MarketplacePage.tsx     # Search, filter, sort, slot selection & booking modal
│   │   ├── WalletPage.tsx          # Reconciled balance summary & transaction ledger
│   │   ├── SessionsPage.tsx        # Learner bookings, cancellations & 1–5 star ratings
│   │   ├── MentorDeskPage.tsx      # Offer creation, slot builder & mentor completions
│   │   └── ui/                     # Accessible ConfirmDialog, ToastContainer, MemberAvatar
│   └── tests/
│       └── skillswap.test.ts       # Automated acceptance tests for business logic
└── vite.config.ts
```

## Implemented Modules & Features

1. **Home (Landing Page)**: Headline `"Your Skills Are Worth Something."`, `Explore Skills` and `Start Teaching` actions, visible student Roll Number (`Roll No: 2601030112`) near the hero introduction and footer attribution (`Developed by Student | Roll No: 2601030112`), live KPI strip, visual explanation of time-credit accounting, interactive category cards, featured mentors, and featured skill cards.
2. **Skill Marketplace**: 13 realistic seeded offers across 6 categories (`Programming`, `AI & ML`, `Design`, `Languages`, `Academics`, `Creative`), live search by title/mentor, category and level filters, sorting by rating/credits/open slots, available-slot counts, `Fully Booked` state, and slot selection modal.
3. **Credit Wallet**: Displays current balance, total debits, refunds, and mentor earnings, live ledger reconciliation proof (`10 + Σ Ledger Entries = Balance`), filterable transaction ledger table, and empty states.
4. **My Sessions**: Lists the active member's booked, completed, and cancelled sessions with policy-aware refund previews, confirmation-protected cancellation, and post-completion 1–5 star ratings.
5. **Mentor Desk**: Validated offer creation form with 7-day future slot builder, sorted incoming learner bookings, and post-start session completion to earn credits.

## Dependencies & Requirements

- **Node.js**: v20+ recommended (v22+ tested)
- **npm**: v10+
- **Core Stack**: React 19, TypeScript, Vite 8, Tailwind CSS 4, Lucide React (`lucide-react`), `tsx` (for running TypeScript tests)

## macOS / Local Setup

1. Ensure Node.js and npm are installed (`node -v && npm -v`). If not, install via Homebrew:
   ```bash
   brew install node
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the local development server:
   ```bash
   npm run dev
   ```
4. Open the printed local URL (default `http://localhost:3000`).

## Running Automated Tests & Type Checks

Run the automated business-logic and invariant test suite:

```bash
npm test
```

Run TypeScript type checking and production build verification:

```bash
npm run lint
npm run build
```

## Editing `YOUR_ROLL_NUMBER`

The student roll number is centralized in `src/config.ts`:

```ts
export const YOUR_ROLL_NUMBER = "2601030112";
```

Updating that constant automatically updates both the hero introduction (`Roll No: ...`) and the landing page footer (`Developed by Student | Roll No: ...`).

## Data Model & Accounting Rules

- **Balance Invariant**: Every member starts with `10` credits (`INITIAL_CREDITS`). At all times:
  `Balance = 10 + Sum(signed ledger entries for member)`.
- **Booking**: Immediately debits `creditCost` (`-cost`) and reserves the slot. Blocks self-booking, insufficient credits, occupied/past slots, >3 active `Booked` sessions per learner, and overlapping active sessions.
- **Cancellation**:
  - `>= 2` hours before start: full refund (`+cost`).
  - `< 2` hours before start: 50% refund rounded down (`Math.floor(cost / 2)`).
  - After start time or on non-`Booked` sessions: rejected.
  - Cancelling releases the reserved slot back to the marketplace and prevents duplicate refunds.
- **Completion & Mentor Earnings**: Mentors may mark a `Booked` session `Completed` only after its scheduled start time (`now >= startIso`). Credits the mentor exactly once (`+cost`).
- **Ratings**: Learners may rate a session once (`1–5`) only after its status is `Completed`, updating the offer's average rating.

## `localStorage` Limitations & Reset Behavior

- All state is persisted under versioned key `skillswap_app_state` (`version: 1`) in `window.localStorage`.
- Data persists across page refreshes within the **same browser profile** on the same machine, and does **not** synchronize across different browsers, incognito sessions, or devices.
- Malformed saved payloads are automatically detected on load and safely recovered to the default seed state.
- Use **Reset Demo Data** in the footer (confirmation-protected) at any time to restore the initial 10-credit balances and seeded offers.

## Known Limitations

- Client-only architecture without backend authentication, real-time cross-user networking, or email notifications.
- Seeded demo offers generate future slot timestamps relative to initial seed creation; if a saved session remains unused for more than 7 days, use **Reset Demo Data** or **Mentor Desk** to add fresh future slots.
- A **Demo Clock** offset selector (`Live Clock`, `+4h`, `+24h`, `+72h`) is provided in the footer solely so evaluators can test late cancellations (`< 2h`) and post-start mentor completions without waiting in real time.
