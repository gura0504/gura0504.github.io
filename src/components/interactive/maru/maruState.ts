import { OS_EVENTS, emitOsEvent, type MaruShaftStats } from '../../../lib/osBus';

export const MARU_PET_COMBO_TARGET = 7;
export const MARU_PET_COMBO_WINDOW_MS = 4500;
export const MARU_CLEAR_FISH_TARGET = 100;

const STORAGE_KEY = 'kelvin-os-maru-shaft-stats';

export const DEFAULT_MARU_STATS: MaruShaftStats = {
  unlocked: false,
  bestFloor: 0,
  bestFish: 0,
  cleared: false,
};

/**
 * Pure sliding-window combo evaluator (unit-testable outside the DOM).
 */
export function recordPetTimestamp(
  prevTimestamps: readonly number[],
  nowMs: number,
  windowMs: number = MARU_PET_COMBO_WINDOW_MS
): number[] {
  const recent = prevTimestamps.filter((ts) => nowMs - ts <= windowMs && ts <= nowMs);
  return [...recent, nowMs];
}

export function prunePetTimestamps(
  prevTimestamps: readonly number[],
  nowMs: number,
  windowMs: number = MARU_PET_COMBO_WINDOW_MS
): number[] {
  return prevTimestamps.filter((ts) => nowMs - ts <= windowMs && ts <= nowMs);
}

export function getMaruRank(floor: number, cleared: boolean): string {
  if (cleared) return '★ LEGENDARY CHONK ★';
  if (floor >= 50) return 'MARU-OS OVERLORD';
  if (floor >= 25) return 'MIDNIGHT TABBY';
  if (floor >= 10) return 'ROOFTOP RUNNER';
  return 'SLEEPY KITTEN';
}

export function loadMaruStats(): MaruShaftStats {
  if (typeof window === 'undefined') return { ...DEFAULT_MARU_STATS };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_MARU_STATS };
    const parsed = JSON.parse(raw) as Partial<MaruShaftStats>;
    return {
      unlocked: Boolean(parsed.unlocked),
      bestFloor: typeof parsed.bestFloor === 'number' && parsed.bestFloor > 0 ? Math.floor(parsed.bestFloor) : 0,
      bestFish: typeof parsed.bestFish === 'number' && parsed.bestFish > 0 ? Math.floor(parsed.bestFish) : 0,
      cleared: Boolean(parsed.cleared),
    };
  } catch {
    return { ...DEFAULT_MARU_STATS };
  }
}

export function saveMaruStats(update: Partial<MaruShaftStats>): MaruShaftStats {
  const current = loadMaruStats();
  const next: MaruShaftStats = {
    unlocked: current.unlocked || Boolean(update.unlocked),
    bestFloor: Math.max(current.bestFloor, update.bestFloor ?? 0),
    bestFish: Math.max(current.bestFish, update.bestFish ?? 0),
    cleared: current.cleared || Boolean(update.cleared),
  };

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors in private browsing
    }
    emitOsEvent(OS_EVENTS.MARU_SHAFT_STATS, next);
  }

  return next;
}
