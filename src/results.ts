/** What the results screen shows, as plain data. */
import { ROOM_COUNT, formatTime, goldRooms, medalFor, silverTarget, type Medal, type Progress } from "./progress";
import { roomDef } from "./room";

export interface ResultsButton {
  id: "retry" | "next" | "rooms";
  text: string;
  /** What a screen reader says. */
  label: string;
}

export interface ResultsView {
  heading: string;
  medal: Medal;
  /** "NOISE 9 - GOLD AT 6": this run's noise and the next medal to aim for. */
  noise: string;
  time: string;
  /** "BEST 4", only when an earlier run was better than this one. */
  best: string | null;
  /** "GOLD 3 OF 6", after room 6 only. */
  goldCount: string | null;
  buttons: ResultsButton[];
}

function noiseLine(room: number, noise: number, medal: Medal): string {
  if (medal === "gold") return `NOISE ${noise}`;
  if (medal === "silver") return `NOISE ${noise} - GOLD AT ${roomDef(room).gold}`;
  return `NOISE ${noise} - SILVER AT ${silverTarget(room)}`;
}

/** `progress` must already include this clear. The medal and noise line come from this run's noise. */
export function resultsView(progress: Progress, room: number, noise: number, seconds: number): ResultsView {
  const last = room === ROOM_COUNT;
  const best = progress.best[room - 1] ?? noise;
  const medal = medalFor(room, noise);
  const buttons: ResultsButton[] = [{ id: "retry", text: "RETRY", label: "Retry the room" }];
  if (!last) buttons.push({ id: "next", text: "NEXT", label: "Next room" });
  buttons.push({ id: "rooms", text: "ROOMS", label: "Back to the rooms" });
  return {
    heading: last ? "ALL ROOMS CLEAR" : "ROOM CLEAR",
    medal,
    noise: noiseLine(room, noise, medal),
    time: `TIME ${formatTime(seconds)}`,
    best: best < noise ? `BEST ${best}` : null,
    goldCount: last ? `GOLD ${goldRooms(progress)} OF ${ROOM_COUNT}` : null,
    buttons,
  };
}

/** A room's hint line isn't shown once that room has been cleared. */
export function hintShown(progress: Progress, room: number): boolean {
  return (progress.best[room - 1] ?? null) === null;
}
