/** Drawing a new wave: columns passed by a drag, ink, and the column the hacker stands on. */
import { COLUMN_COUNT, MAX_LEVEL, columnOfTile, roomDef } from "./room";
import type { WorldState } from "./world";

/** A proposed wave that has not been committed. */
export interface Drawing {
  /** Levels of columns 1 to 16 as drawn. */
  wave: readonly number[];
  /** The column the pointer was last over in this drag, or null before the first point of a drag. */
  last: number | null;
}

/** The sum of all column levels. A drawing may not use more than the room's ink. */
export function inkUsed(wave: readonly number[]): number {
  return wave.reduce((sum, level) => sum + level, 0);
}

/** The column the hacker's middle is over, or null on a ledge. */
export function occupiedColumn(x: number): number | null {
  return columnOfTile(Math.floor(x));
}

/** The wave the room shows: the drawing while there is one, otherwise the real wave. */
export function shownWave(state: WorldState): readonly number[] {
  return state.drawing ? state.drawing.wave : state.wave;
}

/** Column 1 to 16 under `localX`, measured from the left edge of column 1. Outside the sides gives 1 or 16. */
export function editorColumnAt(localX: number, columnWidth: number): number {
  const column = Math.floor(localX / columnWidth) + 1;
  return Math.min(Math.max(column, 1), COLUMN_COUNT);
}

/** Level under `localY`, measured from the top of the top row. Row 1 is the bottom row; the base strip or lower is 0. */
export function editorLevelAt(localY: number, rowHeight: number): number {
  const row = Math.floor(localY / rowHeight);
  return Math.min(Math.max(MAX_LEVEL - row, 0), MAX_LEVEL);
}

/** Set one column, within the ink and keeping the occupied column at level 1 or more. */
function setColumn(wave: readonly number[], column: number, wanted: number, ink: number, occupied: number | null): number[] {
  const index = column - 1;
  const current = wave[index] ?? 0;
  const others = inkUsed(wave) - current;
  const floor = column === occupied ? 1 : 0;
  const level = Math.min(Math.max(wanted, floor), MAX_LEVEL);
  // Never lower than it already is: a drawing is always valid, so the cap can't go below the current level.
  const capped = Math.max(Math.min(level, ink - others), Math.min(current, level));
  const next = [...wave];
  next[index] = capped;
  return next;
}

/** Can the editor take a press now? Not while locked, failed or cleared. */
function canDraw(state: WorldState): boolean {
  if (state.status !== "playing" || state.paused || state.lock > 0) return false;
  return state.drawing !== null || !state.frozen;
}

/** Move the pointer to `column` at `level`, filling in the columns skipped since the last point. */
export function dragEditor(state: WorldState, column: number, level: number): WorldState {
  const drawing = state.drawing;
  // A drag that was already going when the game paused must not keep changing the drawing.
  if (!drawing || state.paused) return state;
  const ink = roomDef(state.roomNumber).ink;
  const occupied = occupiedColumn(state.x);
  const step = drawing.last !== null && column < drawing.last ? -1 : 1;
  // The column the pointer just left keeps what it was given; only the columns after it are filled in.
  const first = drawing.last === null || drawing.last === column ? column : drawing.last + step;
  let wave = drawing.wave;
  for (let c = first; c !== column + step; c += step) wave = setColumn(wave, c, level, ink, occupied);
  return { ...state, drawing: { wave, last: column } };
}

/** Pressing in the editor starts a drawing (or carries on with the one that exists) and freezes the world. */
export function pressEditor(state: WorldState, column: number, level: number): WorldState {
  if (!canDraw(state)) return state;
  const drawing = state.drawing ?? { wave: state.wave, last: null };
  return dragEditor({ ...state, drawing: { ...drawing, last: null }, frozen: true }, column, level);
}

/** Letting go keeps the drawing and keeps time frozen. */
export function releaseEditor(state: WorldState): WorldState {
  if (!state.drawing) return state;
  return { ...state, drawing: { ...state.drawing, last: null } };
}

/** Throw the drawing away and restart time. */
export function cancelDrawing(state: WorldState): WorldState {
  if (!state.drawing) return state;
  return { ...state, drawing: null, frozen: false };
}
