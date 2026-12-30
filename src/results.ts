/** What the results screen shows, as plain data. */
import { GOLD_TOTAL, ROOM_COUNT, formatTime, medalFor, nextTarget, totalScore, type Medal, type Progress } from "./progress";

export interface ResultsButton {
  id: "retry" | "next" | "rooms";
  text: string;
  /** What a screen reader says. */
  label: string;
}

export interface ResultsView {
  noise: string;
  medal: Medal;
  best: string;
  time: string;
  target: string;
  next: boolean;
  gotOut: boolean;
  /** "TOTAL n / GOLD 48" once every room is cleared, shown after room 6 only. */
  total: string | null;
  buttons: ResultsButton[];
}

/** `progress` must already include this clear. The medal and target come from this run's noise. */
export function resultsView(progress: Progress, room: number, noise: number, seconds: number): ResultsView {
  const last = room === ROOM_COUNT;
  const best = progress.best[room - 1] ?? noise;
  const total = last ? totalScore(progress) : null;
  const buttons: ResultsButton[] = [{ id: "retry", text: "RETRY", label: "Retry the room" }];
  if (!last) buttons.push({ id: "next", text: "NEXT", label: "Next room" });
  buttons.push({ id: "rooms", text: "ROOMS", label: "Back to the rooms" });
  return {
    noise: `NOISE ${noise}`,
    medal: medalFor(room, noise),
    best: `BEST ${best}`,
    time: `TIME ${formatTime(seconds)}`,
    target: nextTarget(room, noise),
    next: !last,
    gotOut: last,
    total: total === null ? null : `TOTAL ${total} / GOLD ${GOLD_TOTAL}`,
    buttons,
  };
}

/** A room's hint line isn't shown once that room has been cleared. */
export function hintShown(progress: Progress, room: number): boolean {
  return (progress.best[room - 1] ?? null) === null;
}
