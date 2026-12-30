/** Drone rules: a listener hears commits and goes to look; a sentry never reacts. Positions are in tiles. */
import type { Drone } from "./light";
import type { DroneDef, Facing } from "./room";
import { TUNING } from "./tuning";

/** Absorbs float error at the edge of the reach and when timers are added up. */
const EPSILON = 1e-6;

export type DroneMode = "hover" | "heard" | "fly" | "look" | "return";

export interface DroneState extends Drone {
  kind: DroneDef["kind"];
  /** The post: where it hovers, and the way it faces there. */
  post: { x: number; facing: Facing };
  mode: DroneMode;
  /** Seconds spent in the current mode. */
  elapsed: number;
  /** Where Fly is going: the source of the last commit it heard. */
  target: number;
}

export function startDrone(def: DroneDef): DroneState {
  return {
    kind: def.kind,
    x: def.x,
    facing: def.facing,
    post: { x: def.x, facing: def.facing },
    mode: "hover",
    elapsed: 0,
    target: def.x,
  };
}

/** Heard when the horizontal distance to the source is at most the reach. Walls don't matter. */
export function hearsCommit(drone: DroneState, source: number, reach: number): boolean {
  return drone.kind === "listener" && Math.abs(drone.x - source) <= reach + EPSILON;
}

/** A commit goes off. A listener in reach starts Heard again, in any state; anything else is unchanged. */
export function hearCommit(drone: DroneState, source: number, reach: number): DroneState {
  if (!hearsCommit(drone, source, reach)) return drone;
  return { ...drone, mode: "heard", elapsed: 0, target: source };
}

/** Move toward `to` at the fly speed. Returns the new x and whether it arrived. */
function flyToward(x: number, to: number, seconds: number): { x: number; arrived: boolean } {
  const distance = to - x;
  const move = TUNING.flySpeed * seconds;
  if (Math.abs(distance) <= move + EPSILON) return { x: to, arrived: true };
  return { x: x + Math.sign(distance) * move, arrived: false };
}

/** One step of `seconds` of world time. */
export function stepDrone(drone: DroneState, seconds: number): DroneState {
  if (drone.kind === "sentry" || drone.mode === "hover") return drone;
  const elapsed = drone.elapsed + seconds;

  switch (drone.mode) {
    case "heard":
      return elapsed + EPSILON >= TUNING.heardSeconds ? { ...drone, mode: "fly", elapsed: 0 } : { ...drone, elapsed };
    case "look":
      return elapsed + EPSILON >= TUNING.lookSeconds ? { ...drone, mode: "return", elapsed: 0 } : { ...drone, elapsed };
    case "fly": {
      const { x, arrived } = flyToward(drone.x, drone.target, seconds);
      const facing: Facing = x === drone.x ? drone.facing : x > drone.x ? 1 : -1;
      return arrived ? { ...drone, x, facing, mode: "look", elapsed: 0 } : { ...drone, x, facing, elapsed };
    }
    case "return": {
      const { x, arrived } = flyToward(drone.x, drone.post.x, seconds);
      if (arrived) return { ...drone, x, facing: drone.post.facing, mode: "hover", elapsed: 0 };
      const facing: Facing = x > drone.x ? 1 : -1;
      return { ...drone, x, facing, elapsed };
    }
  }
}
