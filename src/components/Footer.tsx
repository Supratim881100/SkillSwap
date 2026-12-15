import { Clock, RotateCcw } from "lucide-react";
import skillSwapLogo from "../assets/images/skillswap_logo.png";
import { YOUR_ROLL_NUMBER } from "../config";
import type { AppModule } from "../types/skillswap";

interface FooterProps {
  onNavigate: (module: AppModule) => void;
  onRequestReset: () => void;
  demoOffsetHours: number;
  onChangeDemoOffset: (hours: number) => void;
}

export function Footer({
  onNavigate,
  onRequestReset,
  demoOffsetHours,
  onChangeDemoOffset,
}: FooterProps) {
  return (
    <footer className="mt-20 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-3">
          <div>
            <button
              type="button"
              onClick={() => onNavigate("home")}
              aria-label="SkillSwap Home"
              className="inline-block rounded focus-visible:outline-2 focus-visible:outline-indigo-600"
            >
              <img
                src={skillSwapLogo}
                alt="SkillSwap"
                className="h-14 w-auto object-contain"
              />
            </button>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-xs">
              Teach what you know. Learn what you love. Peer-to-peer student mentoring built around
              a transparent time-credit ledger.
            </p>
            <p className="mt-4 text-xs text-slate-500 leading-relaxed max-w-xs">
              Data is persisted locally in this browser profile via localStorage and does not sync
              across different browsers or devices.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">Modules</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate("home")}
                  className="hover:text-indigo-700 transition-colors"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate("marketplace")}
                  className="hover:text-indigo-700 transition-colors"
                >
                  Skill Marketplace
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate("wallet")}
                  className="hover:text-indigo-700 transition-colors"
                >
                  Credit Wallet
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate("sessions")}
                  className="hover:text-indigo-700 transition-colors"
                >
                  My Sessions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate("mentor")}
                  className="hover:text-indigo-700 transition-colors"
                >
                  Mentor Desk
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">Demo Data & Clock</h3>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              Restore the initial 10-credit demo state or shift the local demo clock to test late
              cancellations and post-start session completions.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onRequestReset}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-indigo-600 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                Reset Demo Data
              </button>

              <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700">
                <Clock className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                <span className="sr-only">Demo clock offset</span>
                <select
                  aria-label="Demo clock offset"
                  value={demoOffsetHours}
                  onChange={(e) => onChangeDemoOffset(Number(e.target.value))}
                  className="bg-transparent font-medium text-slate-800 focus:outline-none"
                >
                  <option value={0}>Live Clock</option>
                  <option value={4}>Demo Clock +4h</option>
                  <option value={24}>Demo Clock +24h</option>
                  <option value={72}>Demo Clock +72h</option>
                </select>
              </label>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-medium text-slate-800">
            Developed by Student | Roll No: {YOUR_ROLL_NUMBER}
          </p>
          <p className="text-xs text-slate-500">
            SkillSwap · Teach What You Know. Learn What You Love.
          </p>
        </div>
      </div>
    </footer>
  );
}
