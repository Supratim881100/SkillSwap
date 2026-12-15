import { Check, ChevronDown, Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import skillSwapLogo from "../assets/images/skillswap_logo.png";
import { YOUR_ROLL_NUMBER } from "../config";
import type { AppModule, Member } from "../types/skillswap";
import { MemberAvatar } from "./ui/MemberAvatar";

interface NavbarProps {
  activeModule: AppModule;
  onNavigate: (module: AppModule) => void;
  members: Member[];
  activeMember: Member;
  balances: Record<string, number>;
  onSwitchMember: (memberId: string) => void;
}

const NAV_ITEMS: { id: AppModule; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "marketplace", label: "Marketplace" },
  { id: "wallet", label: "Wallet" },
  { id: "sessions", label: "My Sessions" },
  { id: "mentor", label: "Mentor Desk" },
];

export function Navbar({
  activeModule,
  onNavigate,
  members,
  activeMember,
  balances,
  onSwitchMember,
}: NavbarProps) {
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setSwitcherOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const currentBalance = balances[activeMember.id] ?? 0;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
        {/* Zone 1: Brand logo & Roll No */}
        <button
          type="button"
          onClick={() => {
            onNavigate("home");
            setMobileMenuOpen(false);
          }}
          aria-label="SkillSwap Home"
          className="flex flex-col items-start text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-600 rounded"
        >
          <img
            src={skillSwapLogo}
            alt="SkillSwap"
            className="h-10 sm:h-11 w-auto object-contain"
          />
          <span className="text-[11px] font-medium leading-none text-slate-500">
            Roll No: {YOUR_ROLL_NUMBER}
          </span>
        </button>

        {/* Zone 2: 5 concise single-line module links */}
        <nav aria-label="Primary modules" className="hidden lg:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-600 rounded ${
                  isActive
                    ? "text-indigo-700"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[19px] h-0.5 bg-indigo-600"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Member Switcher & Credit Balance + Mobile Drawer Trigger */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setSwitcherOpen((prev) => !prev)}
              aria-expanded={switcherOpen}
              aria-haspopup="listbox"
              className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-left text-sm hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-indigo-600 transition-colors whitespace-nowrap shrink-0"
            >
              <MemberAvatar member={activeMember} size="sm" />
              <span className="font-medium text-slate-900 hidden sm:inline max-w-[120px] truncate">
                {activeMember.name}
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                ·
              </span>
              <span className="font-mono text-xs font-semibold text-indigo-700 tabular-nums">
                {currentBalance} cr
              </span>
              <ChevronDown className="h-4 w-4 text-slate-400" aria-hidden="true" />
            </button>

            {switcherOpen && (
              <div
                role="listbox"
                aria-label="Switch demo student profile"
                className="absolute right-0 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl"
              >
                <div className="px-3 py-2 text-xs font-medium text-slate-500 border-b border-slate-100">
                  Switch Demo Student
                </div>
                <div className="mt-1 space-y-0.5">
                  {members.map((member) => {
                    const selected = member.id === activeMember.id;
                    const bal = balances[member.id] ?? 0;
                    return (
                      <button
                        key={member.id}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          onSwitchMember(member.id);
                          setSwitcherOpen(false);
                        }}
                        className={`flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left transition-colors ${
                          selected
                            ? "bg-indigo-50 text-indigo-950"
                            : "hover:bg-slate-50 text-slate-900"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <MemberAvatar member={member} size="sm" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">{member.name}</p>
                            <p className="text-xs text-slate-500 truncate">{member.major}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                            {bal} cr
                          </span>
                          {selected && <Check className="h-4 w-4 text-indigo-600" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
            className="lg:hidden rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-indigo-600"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile modules"
          className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigate(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
