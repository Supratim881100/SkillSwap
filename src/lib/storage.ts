import { STORAGE_KEY, STORAGE_VERSION } from "../config";
import { createInitialState } from "../data/seedData";
import type { SkillSwapState } from "../types/skillswap";
import { reconcileAllBalances } from "./skillswapEngine";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidStateShape(candidate: unknown): candidate is SkillSwapState {
  if (!isRecord(candidate)) return false;
  if (candidate.version !== STORAGE_VERSION) return false;
  if (typeof candidate.activeMemberId !== "string") return false;
  if (!Array.isArray(candidate.members) || candidate.members.length === 0) return false;
  if (!isRecord(candidate.balances)) return false;
  if (!Array.isArray(candidate.offers)) return false;
  if (!Array.isArray(candidate.bookings)) return false;
  if (!Array.isArray(candidate.ledger)) return false;
  if (!Array.isArray(candidate.reviews)) return false;
  if (typeof candidate.idCounter !== "number" || !Number.isFinite(candidate.idCounter)) return false;

  const memberIds = new Set(
    candidate.members
      .filter((m) => isRecord(m) && typeof m.id === "string" && typeof m.name === "string")
      .map((m) => (m as { id: string }).id),
  );
  if (memberIds.size !== candidate.members.length) return false;
  if (!memberIds.has(candidate.activeMemberId)) return false;

  for (const offer of candidate.offers) {
    if (
      !isRecord(offer) ||
      typeof offer.id !== "string" ||
      typeof offer.title !== "string" ||
      typeof offer.mentorId !== "string" ||
      !Array.isArray(offer.slots)
    ) {
      return false;
    }
  }

  for (const entry of candidate.ledger) {
    if (
      !isRecord(entry) ||
      typeof entry.id !== "string" ||
      typeof entry.memberId !== "string" ||
      typeof entry.amount !== "number" ||
      !Number.isFinite(entry.amount) ||
      typeof entry.bookingId !== "string"
    ) {
      return false;
    }
  }

  return true;
}

export interface StorageLoadResult {
  state: SkillSwapState;
  recoveredFromMalformed: boolean;
}

function getSafeLocalStorage(): Pick<Storage, "getItem" | "setItem"> | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function loadPersistedState(
  storage: Pick<Storage, "getItem" | "setItem"> | null = getSafeLocalStorage(),
  now: Date = new Date(),
): StorageLoadResult {
  if (!storage) {
    return { state: createInitialState(now), recoveredFromMalformed: false };
  }

  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createInitialState(now);
      storage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return { state: seeded, recoveredFromMalformed: false };
    }

    const parsed: unknown = JSON.parse(raw);
    if (!isValidStateShape(parsed)) {
      const seeded = createInitialState(now);
      storage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return { state: seeded, recoveredFromMalformed: true };
    }

    const reconciled: SkillSwapState = {
      ...parsed,
      balances: reconcileAllBalances(parsed),
    };
    return { state: reconciled, recoveredFromMalformed: false };
  } catch {
    const seeded = createInitialState(now);
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(seeded));
    } catch {
      // Ignore storage quota issues in restricted browsing environments
    }
    return { state: seeded, recoveredFromMalformed: true };
  }
}

export function savePersistedState(
  state: SkillSwapState,
  storage: Pick<Storage, "setItem"> | null = getSafeLocalStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues
  }
}

export function resetPersistedState(
  storage: Pick<Storage, "setItem"> | null = getSafeLocalStorage(),
  now: Date = new Date(),
): SkillSwapState {
  const fresh = createInitialState(now);
  savePersistedState(fresh, storage);
  return fresh;
}
