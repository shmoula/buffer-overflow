import { ROOMS, roomDef } from "./room";
import { TUNING } from "./tuning";

export type Medal = "gold" | "silver" | "bronze";

/** What the player has achieved so far. Plain data, safe to save. */
export interface Progress {
  /** Lowest noise each room was cleared with (rooms 1 to 6), or null when never cleared. */
  best: readonly (number | null)[];
  /** Rooms 1 to this number are unlocked. */
  unlocked: number;
  mute: boolean;
}

export const ROOM_COUNT = ROOMS.length;

export function freshProgress(): Progress {
  return { best: Array<number | null>(ROOM_COUNT).fill(null), unlocked: 1, mute: false };
}

export function silverTarget(room: number): number {
  const target = TUNING.silverTargets[room - 1];
  if (target === undefined) throw new Error(`No room ${room}`);
  return target;
}

export function medalFor(room: number, noise: number): Medal {
  if (noise <= roomDef(room).gold) return "gold";
  if (noise <= silverTarget(room)) return "silver";
  return "bronze";
}

/** Keeps the lowest noise as the room's best and unlocks the next room. */
export function recordClear(progress: Progress, room: number, noise: number): Progress {
  const old = progress.best[room - 1] ?? null;
  const best = progress.best.map((value, index) =>
    index === room - 1 && (old === null || noise < old) ? noise : value,
  );
  return { ...progress, best, unlocked: Math.max(progress.unlocked, Math.min(room + 1, ROOM_COUNT)) };
}

/** Unlocks rooms 1 to N, for `?room=N`. Never locks a room again. */
export function unlockUpTo(progress: Progress, room: number): Progress {
  return { ...progress, unlocked: Math.max(progress.unlocked, Math.min(room, ROOM_COUNT)) };
}

/** The room PLAY opens: the first unlocked room that isn't cleared, else the rooms screen. */
export function playTarget(progress: Progress): number | "rooms" {
  for (let room = 1; room <= progress.unlocked; room++) {
    if (progress.best[room - 1] === null) return room;
  }
  return "rooms";
}

/** How many rooms have a Best that earns gold. */
export function goldRooms(progress: Progress): number {
  let count = 0;
  for (let room = 1; room <= ROOM_COUNT; room++) {
    const best = progress.best[room - 1] ?? null;
    if (best !== null && medalFor(room, best) === "gold") count++;
  }
  return count;
}

/** World seconds as m:ss, such as 0:34. */
export function formatTime(seconds: number): string {
  const whole = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  const rest = whole % 60;
  return `${Math.floor(whole / 60)}:${rest < 10 ? "0" : ""}${rest}`;
}
