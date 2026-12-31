/**
 * One fixed step of a whole room: walking, freeze, clear, data and door, and fail.
 * Plain functions: a state goes in, a new state comes out.
 */
import { startDrone, stepDrone, type DroneState } from "./drone";
import type { Drawing } from "./editor";
import { isHeadLit } from "./light";
import { TUNING } from "./tuning";
import { roomDef, roomTerrain, type Facing, type Terrain } from "./room";
import { isOverHole, settle, walk } from "./walk";

/** The world always advances in steps of exactly this many seconds. */
export const STEP = 1 / 60;
/** How long the room stays on screen after Fell before it restarts. */
export const FAIL_SECONDS = 1.2;
/** Steps over which the drawn columns move to their new level after a commit (0.2 s). */
export const CHANGE_TICKS = 12;
const FAIL_TICKS = Math.round(FAIL_SECONDS / STEP);
/** Lit steps in a row that make the hacker Seen. */
const SEEN_TICKS = Math.round(TUNING.seenSeconds / STEP);
/** Guards against float drift when frame times are added up. */
const EPSILON = 1e-6;

export interface WorldState {
  roomNumber: number;
  /** Levels of columns 1 to 16. */
  wave: readonly number[];
  /** The hacker's middle, in tiles. */
  x: number;
  facing: Facing;
  /** Walked during the last step; the picture uses it for the 2-step walk. */
  walking: boolean;
  /** Whole steps of world time since the room started. The room clock is ticks / 60. */
  ticks: number;
  /** Room noise: the sum of all commits since the room started. */
  noise: number;
  /** Seconds of lock left after a commit. */
  lock: number;
  /** Room 6: the data has been taken and the door is open. */
  dataTaken: boolean;
  /** The drone, or null. */
  drone: DroneState | null;
  /** Steps in a row the hacker's head has been lit. The "!" shows while it is above 0. */
  litTicks: number;
  /** `fell` and `seen` show the room for FAIL_SECONDS and then restart it. `cleared` freezes it for good. */
  status: "playing" | "fell" | "seen" | "cleared";
  /** Steps spent in `fell` or `seen`. */
  failTicks: number;
  /** While true a step changes nothing because a drawing exists. */
  frozen: boolean;
  /** PAUSED: a step changes nothing, and the editor ignores presses. A drawing is kept. */
  paused: boolean;
  /** The player looked away during the failure screen: open PAUSED when the room has restarted. */
  pauseQueued: boolean;
  /** Only for drawing: the wave before the last commit, while its columns glide to the new levels. */
  change: { from: readonly number[]; ticks: number } | null;
  /** The drawing in the editor, or null. While it exists the world is frozen. */
  drawing: Drawing | null;
  /** Seconds handed to `advance` that did not yet make a whole step. */
  leftover: number;
}

export interface WorldInput {
  /** Walking direction held: -1 left, 0 none, 1 right. */
  dir: -1 | 0 | 1;
}

export function startRoom(roomNumber: number): WorldState {
  const droneDef = roomDef(roomNumber).drone;
  return {
    roomNumber,
    wave: roomDef(roomNumber).wave,
    x: 1.5,
    facing: 1,
    walking: false,
    ticks: 0,
    noise: 0,
    lock: 0,
    dataTaken: false,
    drone: droneDef && startDrone(droneDef),
    litTicks: 0,
    status: "playing",
    failTicks: 0,
    frozen: false,
    paused: false,
    pauseQueued: false,
    change: null,
    drawing: null,
    leftover: 0,
  };
}

export function terrainOf(state: WorldState): Terrain {
  return { ...roomTerrain(roomDef(state.roomNumber)), wave: state.wave };
}

/** The room clock in seconds of world time. */
export function clockSeconds(state: WorldState): number {
  return state.ticks * STEP;
}

/** Rooms 1 to 5: always open. Room 6: once the data is taken. */
export function doorOpen(state: WorldState): boolean {
  return roomDef(state.roomNumber).dataTile === null || state.dataTaken;
}

/**
 * Change the wave. Level changes count at once for the rules: the hacker rides a
 * column that moves under them, and a wall that rises beside them nudges them to 0.4 from it.
 */
export function replaceWave(state: WorldState, wave: readonly number[]): WorldState {
  const next = { ...state, wave };
  return { ...next, x: settle(terrainOf(next), state.x) };
}

function nextChange(change: WorldState["change"]): WorldState["change"] {
  if (!change || change.ticks + 1 >= CHANGE_TICKS) return null;
  return { ...change, ticks: change.ticks + 1 };
}

/** One fixed step of 1/60 s. */
export function stepWorld(state: WorldState, input: WorldInput): WorldState {
  if (state.frozen || state.paused || state.status === "cleared") return state;

  if (state.status === "fell" || state.status === "seen") {
    const failTicks = state.failTicks + 1;
    if (failTicks >= FAIL_TICKS) {
      return { ...startRoom(state.roomNumber), paused: state.pauseQueued, leftover: state.leftover };
    }
    return { ...state, failTicks };
  }

  const def = roomDef(state.roomNumber);
  const terrain = terrainOf(state);
  const x = walk(terrain, state.x, input.dir, STEP);
  const next: WorldState = {
    ...state,
    x,
    walking: input.dir !== 0 && x !== state.x,
    facing: input.dir === 0 ? state.facing : input.dir,
    ticks: state.ticks + 1,
    lock: state.lock - STEP < EPSILON ? 0 : state.lock - STEP,
    change: nextChange(state.change),
    drone: state.drone && stepDrone(state.drone, STEP),
  };

  if (isOverHole(terrain, x)) return { ...next, walking: false, status: "fell", failTicks: 0 };

  if (def.dataTile === null) {
    return x >= def.doorTile ? { ...next, walking: false, change: null, status: "cleared" } : lightStep(next, terrain);
  }
  // Room 6: the data first, then the door.
  if (!state.dataTaken) return lightStep(x >= def.dataTile ? { ...next, dataTaken: true } : next, terrain);
  return x < def.doorTile + 1 ? { ...next, walking: false, change: null, status: "cleared" } : lightStep(next, terrain);
}

/** Count lit steps; leaving the light resets the count. Lit long enough is Seen. */
function lightStep(state: WorldState, terrain: Terrain): WorldState {
  const lit = state.drone !== null && isHeadLit(terrain, state.drone, state.x);
  const litTicks = lit ? state.litTicks + 1 : 0;
  if (litTicks >= SEEN_TICKS) return { ...state, litTicks, walking: false, status: "seen", failTicks: 0 };
  return { ...state, litTicks };
}

/** Whether the hacker cannot walk now: a drawing, PAUSED, the failure screen or a cleared room. */
export function isStopped(state: WorldState): boolean {
  return state.frozen || state.paused || state.status !== "playing";
}

/** Advance by `seconds` of real time, in whole steps of 1/60 s. A frozen world ignores the time. */
export function advance(state: WorldState, seconds: number, input: WorldInput): WorldState {
  if (state.frozen || state.paused) return state;
  const total = state.leftover + seconds;
  const steps = Math.floor(total / STEP + EPSILON);
  let current: WorldState = { ...state, leftover: Math.max(0, total - steps * STEP) };
  for (let i = 0; i < steps; i++) current = stepWorld(current, input);
  return current;
}
