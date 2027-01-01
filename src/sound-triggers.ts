/** Which sounds an event makes: plain functions, so the wiring in main only plays what they say. */
import { previewCommit } from "./commit";
import { hearsCommit } from "./drone";
import type { WorldState } from "./world";

export interface CommitSounds {
  /** The commit tone and thump, or null when the commit made no noise. */
  commit: { wave: readonly number[]; noise: number } | null;
  /** The two listener beeps. */
  listenerHeard: boolean;
}

const SILENT: CommitSounds = { commit: null, listenerHeard: false };

/** Sounds of a commit, from the state before and after it. A paused or unchanged commit is silent. */
export function commitSounds(before: WorldState, after: WorldState): CommitSounds {
  const preview = previewCommit(before);
  const wave = before.drawing?.wave;
  // A paused or unchanged commit leaves the drawing in place or is a cancel.
  if (!preview || !wave || after.drawing) return SILENT;
  const listenerHeard = before.drone !== null && hearsCommit(before.drone, preview.source, preview.reach);
  return { commit: { wave, noise: preview.noise }, listenerHeard };
}

/** Seen and Fell sound once, at the moment the room goes from playing to seen or fell. */
export function failureSound(
  previous: WorldState["status"],
  current: WorldState["status"],
): "seen" | "fell" | null {
  if (previous !== "playing") return null;
  return current === "seen" || current === "fell" ? current : null;
}
