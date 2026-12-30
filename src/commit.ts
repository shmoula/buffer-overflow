/** Committing a drawing: noise, source, reach, the lock, and the unchanged wave. */
import { cancelDrawing } from "./editor";
import { tileOfColumn } from "./room";
import { TUNING } from "./tuning";
import { CHANGE_TICKS, replaceWave, type WorldState } from "./world";

/** Noise of a change: the sum over all columns of |old level − new level|. */
export function noiseOf(oldWave: readonly number[], newWave: readonly number[]): number {
  return oldWave.reduce((sum, level, index) => sum + Math.abs(level - (newWave[index] ?? level)), 0);
}

/**
 * Source of a change: the average middle x of the changed columns,
 * each weighted by how many levels it changed. Null when nothing changed.
 */
export function sourceOf(oldWave: readonly number[], newWave: readonly number[]): number | null {
  let weighted = 0;
  let total = 0;
  oldWave.forEach((level, index) => {
    const changed = Math.abs(level - (newWave[index] ?? level));
    weighted += changed * (tileOfColumn(index + 1) + 0.5);
    total += changed;
  });
  return total === 0 ? null : weighted / total;
}

/** How far a commit of this noise carries, in tiles. */
export function reachOf(noise: number): number {
  return TUNING.reachBase + noise / TUNING.reachNoiseDivisor;
}

export interface CommitPreview {
  noise: number;
  source: number;
  reach: number;
}

/** What committing the drawing would do, or null without a drawing or when nothing changed. */
export function previewCommit(state: WorldState): CommitPreview | null {
  if (!state.drawing) return null;
  const source = sourceOf(state.wave, state.drawing.wave);
  if (source === null) return null;
  const noise = noiseOf(state.wave, state.drawing.wave);
  return { noise, source, reach: reachOf(noise) };
}

/** The noise the drawing would make: 0 without a drawing. */
export function drawingNoise(state: WorldState): number {
  return state.drawing ? noiseOf(state.wave, state.drawing.wave) : 0;
}

/**
 * Apply the whole drawing in one step and restart time. The ground changes at once for the
 * rules; the editor is locked. An unchanged wave is a Cancel: no noise and no lock.
 */
export function commitDrawing(state: WorldState): WorldState {
  const drawing = state.drawing;
  if (!drawing) return state;
  const noise = noiseOf(state.wave, drawing.wave);
  if (noise === 0) return cancelDrawing(state);
  const changed = replaceWave({ ...state, drawing: null, frozen: false }, drawing.wave);
  return {
    ...changed,
    noise: state.noise + noise,
    lock: TUNING.lockSeconds,
    change: { from: state.wave, ticks: 0 },
  };
}

/** The levels to draw: columns that just changed glide from their old level over 0.2 s. */
export function animatedWave(state: WorldState): readonly number[] {
  const change = state.change;
  if (!change) return state.wave;
  const progress = Math.min(change.ticks / CHANGE_TICKS, 1);
  return state.wave.map((level, index) => {
    const from = change.from[index] ?? level;
    return from + (level - from) * progress;
  });
}
