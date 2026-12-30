/** What the title and rooms screens show, as plain data. */
import { medalFor, playTarget, unlockUpTo, type Medal, type Progress } from "./progress";
import { ROOMS, parseRoomParam } from "./room";

export const TITLE_LINES = ["BUFFER", "OVERFLOW"] as const;
export const TAGLINE = ["DRAW SOUND.", "WALK ON IT.", "STAY QUIET."] as const;

export interface RoomCard {
  number: number;
  name: string;
  /** GOLD, SILVER or BRONZE for a cleared room, NEW, or LOCKED. */
  status: "GOLD" | "SILVER" | "BRONZE" | "NEW" | "LOCKED";
  medal: Medal | null;
  /** "BEST 4" for a cleared room, otherwise null. */
  best: string | null;
  /** Locked cards can't be opened. */
  open: boolean;
  /** What a screen reader says. */
  label: string;
}

const MEDAL_WORD = { gold: "GOLD", silver: "SILVER", bronze: "BRONZE" } as const;

export function roomCards(progress: Progress): RoomCard[] {
  return ROOMS.map((room) => {
    const best = progress.best[room.number - 1] ?? null;
    const base = `Room ${room.number} ${room.name}`;
    const { number, name } = room;
    if (number > progress.unlocked) {
      return { number, name, status: "LOCKED", medal: null, best: null, open: false, label: `${base}, LOCKED` };
    }
    if (best === null) {
      return { number, name, status: "NEW", medal: null, best: null, open: true, label: `${base}, NEW` };
    }
    const medal = medalFor(number, best);
    const word = MEDAL_WORD[medal];
    return { number, name, status: word, medal, best: `BEST ${best}`, open: true, label: `${base}, ${word}, BEST ${best}` };
  });
}

/** Where the game opens: a valid `?room=N` opens room N and unlocks rooms 1 to N, otherwise the title. */
export function openingScreen(search: string, progress: Progress): { screen: "title" | number; progress: Progress } {
  const room = parseRoomParam(search);
  if (room === null) return { screen: "title", progress };
  return { screen: room, progress: unlockUpTo(progress, room) };
}

/** What PLAY does: open a room, or the rooms screen when every unlocked room is cleared. */
export function playDestination(progress: Progress): number | "rooms" {
  return playTarget(progress);
}
