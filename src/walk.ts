/** The hacker's movement. Positions are in tiles. */
import { ROOM_WIDTH, levelAt, type Terrain } from "./room";
import { TUNING } from "./tuning";

export const HACKER_WIDTH = 0.8;
export const HACKER_HEIGHT = 1.5;
/** How close the middle may come to a wall, and to the room's edge. */
const MARGIN = HACKER_WIDTH / 2;
const MIN_X = MARGIN;
const MAX_X = ROOM_WIDTH - MARGIN;
/** The longest stretch walked in one go, so that no wall is ever skipped. */
const MAX_STRETCH = 0.25;

/** Is the middle over a level 0 column? That is Fell. */
export function isOverHole(terrain: Terrain, x: number): boolean {
  return levelAt(terrain, Math.floor(x)) === 0;
}

/** Keep x out of the walls beside the tile `tile`, which the hacker stands on, and inside the room. */
function clampBeside(terrain: Terrain, tile: number, x: number): number {
  const here = levelAt(terrain, tile);
  let result = Math.min(Math.max(x, MIN_X), MAX_X);
  if (here === 0) return result;
  if (levelAt(terrain, tile + 1) >= here + 2) result = Math.min(result, tile + 1 - MARGIN);
  if (levelAt(terrain, tile - 1) >= here + 2) result = Math.max(result, tile + MARGIN);
  return result;
}

/**
 * Ride and nudge: the ground may have changed under or beside the hacker.
 * A wall that now overlaps their side pushes them to 0.4 from it.
 */
export function settle(terrain: Terrain, x: number): number {
  const clamped = Math.min(Math.max(x, MIN_X), MAX_X);
  return clampBeside(terrain, Math.floor(clamped), clamped);
}

/**
 * Walk `dir` (-1, 0 or 1) for `seconds`. A wall ahead stops the middle 0.4 before it.
 * Does nothing once the middle is over a hole.
 * Walls behind are not checked: stepping off a cliff must not push the hacker forward.
 */
export function walk(terrain: Terrain, x: number, dir: -1 | 0 | 1, seconds: number): number {
  let remaining = Math.abs(dir) * TUNING.walkSpeed * seconds;
  while (remaining > 0 && !isOverHole(terrain, x)) {
    const stretch = Math.min(remaining, MAX_STRETCH);
    remaining -= stretch;
    const tile = Math.floor(x);
    const here = levelAt(terrain, tile);
    const next = x + dir * stretch;
    if (dir > 0 && levelAt(terrain, tile + 1) >= here + 2) x = Math.min(next, tile + 1 - MARGIN);
    else if (dir < 0 && levelAt(terrain, tile - 1) >= here + 2) x = Math.max(next, tile + MARGIN);
    else x = next;
    x = Math.min(Math.max(x, MIN_X), MAX_X);
  }
  return x;
}
