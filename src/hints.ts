/** Gradual hints: how many failed tries each room has had, and which hint that earns. */
import { roomDef } from "./room";
import { TUNING } from "./tuning";
import type { WorldState } from "./world";

type Status = WorldState["status"];

/** Failed tries per room (index 0 is room 1), for as long as the page is open. */
export type Tries = readonly number[];

export function noTries(): Tries {
  return [];
}

export function countFailedTry(tries: Tries, room: number): Tries {
  const next = [...tries];
  next[room - 1] = (next[room - 1] ?? 0) + 1;
  return next;
}

/** An attempt that was being played and now shows Fell or Seen. */
export function attemptEnded(before: Status, after: Status): boolean {
  return before === "playing" && (after === "fell" || after === "seen");
}

/** A restart ends the attempt only while it is being played; the failure screen already counted it. */
export function restartCounts(status: Status): boolean {
  return status === "playing";
}

/** The one hint to show: a new hint replaces the one before it. */
export function hintFor(tries: Tries, room: number): string {
  const hints = roomDef(room).hints;
  const count = tries[room - 1] ?? 0;
  const reached = TUNING.hintSteps.filter((step) => count >= step).length;
  return hints[Math.min(reached, hints.length - 1)] ?? "";
}
