import { ROOM_COUNT, freshProgress, type Progress } from "./progress";

/** The part of localStorage the game uses, so tests can pass a fake. */
export interface SaveStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const SAVE_KEY = "buffer-overflow-save";

function isBest(value: unknown): value is number | null {
  return value === null || (typeof value === "number" && Number.isInteger(value) && value >= 0);
}

/** Returns the data when it has exactly the right shape, otherwise null. */
function parseProgress(raw: unknown): Progress | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { best, unlocked, mute } = raw as Record<string, unknown>;
  if (!Array.isArray(best) || best.length !== ROOM_COUNT || !best.every(isBest)) return null;
  if (typeof unlocked !== "number" || !Number.isInteger(unlocked) || unlocked < 1 || unlocked > ROOM_COUNT) {
    return null;
  }
  if (typeof mute !== "boolean") return null;
  // A cleared room must be unlocked.
  if (best.some((value, index) => value !== null && index + 1 > unlocked)) return null;
  return { best: best as (number | null)[], unlocked, mute };
}

/** Reads saved progress. Gives a fresh state when storage is blocked, empty or broken. */
export function loadProgress(storage: SaveStorage | null): Progress {
  try {
    const text = storage?.getItem(SAVE_KEY);
    if (!text) return freshProgress();
    return parseProgress(JSON.parse(text)) ?? freshProgress();
  } catch {
    return freshProgress();
  }
}

/** Writes progress. Never throws: a blocked storage just means nothing is saved. */
export function saveProgress(storage: SaveStorage | null, progress: Progress): void {
  try {
    const { best, unlocked, mute } = progress;
    storage?.setItem(SAVE_KEY, JSON.stringify({ best, unlocked, mute }));
  } catch {
    // Saving is blocked or full. The game keeps working without it.
  }
}
