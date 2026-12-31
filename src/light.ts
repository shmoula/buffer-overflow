/** A drone's light: the cone, shadows and the head point. Positions are in tiles. */
import { levelAt, type Facing, type Terrain } from "./room";
import { TUNING } from "./tuning";
import { HACKER_HEIGHT } from "./walk";

/** Drones hover at this level. */
export const DRONE_LEVEL = 10;
/** Absorbs float error exactly at the ratio edges. */
const EPSILON = 1e-9;

export interface Drone {
  /** The drone's middle x. */
  x: number;
  facing: Facing;
}

export interface Point {
  x: number;
  /** Height above the bottom of the room. */
  y: number;
}

/** The hacker's head: their middle x, 1.5 above the ground they stand on. */
export function headPoint(terrain: Terrain, x: number): Point {
  return { x, y: levelAt(terrain, Math.floor(x)) + HACKER_HEIGHT };
}

/**
 * Is a head at `point` in the drone's light? The drawn cone asks this for every point,
 * so the picture and the rule cannot disagree.
 */
export function isLit(terrain: Terrain, drone: Drone, point: Point): boolean {
  const across = (point.x - drone.x) * drone.facing;
  const down = DRONE_LEVEL - point.y;
  if (across <= 0 || down <= 0) return false;
  const ratio = across / down;
  if (ratio < TUNING.lightRatioMin - EPSILON || ratio > TUNING.lightRatioMax + EPSILON) return false;

  // Ground between drone and head, except the head's own tile, at the tile edge nearest the head.
  const own = Math.floor(point.x);
  const step = drone.facing;
  for (let tile = Math.floor(drone.x); tile !== own; tile += step) {
    const edge = step > 0 ? tile + 1 : tile;
    const line = DRONE_LEVEL + ((point.y - DRONE_LEVEL) * (edge - drone.x)) / (point.x - drone.x);
    if (levelAt(terrain, tile) > line) return false;
  }
  return true;
}

/** Is the hacker, standing with their middle at `x`, in the drone's light? */
export function isHeadLit(terrain: Terrain, drone: Drone, x: number): boolean {
  return isLit(terrain, drone, headPoint(terrain, x));
}
