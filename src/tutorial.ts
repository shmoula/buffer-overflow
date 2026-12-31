/** The room 1 tutorial: a ghost hand and a blinking COMMIT, until room 1 has a Best. Plain functions. */
import type { Progress } from "./progress";

/** The hand drags over these columns of the bottom editor row. */
export const HAND_FIRST_COLUMN = 7;
export const HAND_LAST_COLUMN = 10;
/** Seconds for one drag from column 7 to column 10, and the pause before it starts again. */
const DRAG_SECONDS = 1.2;
const PAUSE_SECONDS = 0.6;
/** One full blink: on for half, off for half. */
const BLINK_SECONDS = 0.8;

/** The tutorial exists only in room 1, and only while room 1 has no Best. */
export function tutorialActive(progress: Progress, room: number): boolean {
  return room === 1 && (progress.best[0] ?? null) === null;
}

export interface RoomMoment {
  ticks: number;
  status: "playing" | "fell" | "seen" | "cleared";
}

/**
 * The room restarted if it went from a failure back to playing (Fell and Seen restart inside one
 * step, and the clock may already be back near 0), or if its clock went back.
 */
export function roomRestarted(previous: RoomMoment, now: RoomMoment): boolean {
  const wasFailed = previous.status === "fell" || previous.status === "seen";
  return (wasFailed && now.status === "playing") || now.ticks < previous.ticks;
}

/** The hand shows until a drawing has been started since the room last started or restarted. */
export function handShown(progress: Progress, room: number, drawingStarted: boolean): boolean {
  return tutorialActive(progress, room) && !drawingStarted;
}

/** COMMIT blinks while a drawing exists. */
export function commitBlinks(progress: Progress, room: number, hasDrawing: boolean): boolean {
  return tutorialActive(progress, room) && hasDrawing;
}

/** Whether a blinking button is lit at this moment. */
export function blinkOn(seconds: number): boolean {
  return seconds % BLINK_SECONDS < BLINK_SECONDS / 2;
}

/**
 * Where the hand is, as a column position (7 is the middle of column 7) and whether its finger is pressing.
 * It drags from column 7 to 10, lifts, waits, and starts again.
 */
export function handAt(seconds: number): { column: number; down: boolean } {
  const t = seconds % (DRAG_SECONDS + PAUSE_SECONDS);
  if (t >= DRAG_SECONDS) return { column: HAND_FIRST_COLUMN, down: false };
  const count = HAND_LAST_COLUMN - HAND_FIRST_COLUMN + 1;
  const column = HAND_FIRST_COLUMN + Math.min(count - 1, Math.floor((t / DRAG_SECONDS) * count));
  return { column, down: true };
}
