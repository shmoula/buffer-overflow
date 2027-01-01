/** The six rooms' data, tile and column conversion, and ground level at a tile. */

export const ROOM_WIDTH = 24;
export const ROOM_HEIGHT = 12;
export const COLUMN_COUNT = 16;
export const MAX_LEVEL = 8;
/** Tile of column 1. */
const FIRST_COLUMN_TILE = 4;

export type Facing = -1 | 1;

export interface DroneDef {
  kind: "listener" | "sentry";
  /** The post: x in tiles. */
  x: number;
  facing: Facing;
}

export interface RoomDef {
  number: number;
  name: string;
  /** Starting levels of columns 1 to 16. */
  wave: readonly number[];
  leftLedge: number;
  rightLedge: number;
  ink: number;
  drone: DroneDef | null;
  gold: number;
  /** Hint 1, then the clearer ones that failed tries unlock. */
  hints: readonly string[];
  doorTile: number;
  /** Tile of the data, or null when the room has none. */
  dataTile: number | null;
}

/** What the ground looks like: the wave between two ledges. */
export interface Terrain {
  wave: readonly number[];
  leftLedge: number;
  rightLedge: number;
}

function wave(digits: string): number[] {
  return [...digits].map(Number);
}

const LEFT = -1;

export const ROOMS: readonly RoomDef[] = [
  { number: 1, name: "BRIDGE", wave: wave("1111110000111111"), leftLedge: 1, rightLedge: 1, ink: 16, drone: null, gold: 4, hints: ["DRAW TO FILL THE HOLE"], doorTile: 22, dataTile: null },
  { number: 2, name: "LIFT", wave: wave("1111111111111111"), leftLedge: 1, rightLedge: 6, ink: 28, drone: null, gold: 4, hints: ["STEPS OF 1 ONLY", "BUILD STAIRS TO CLIMB", "OR RIDE A RISING BLOCK"], doorTile: 22, dataTile: null },
  { number: 3, name: "EARS", wave: wave("1111111111111111"), leftLedge: 1, rightLedge: 1, ink: 24, drone: { kind: "listener", x: 14, facing: LEFT }, gold: 1, hints: ["IT HEARS YOU. USE THAT.", "NOISE LURES IT.", "IT TURNS TO NOISE. RUN."], doorTile: 22, dataTile: null },
  { number: 4, name: "CARRY", wave: wave("0000000000000000"), leftLedge: 1, rightLedge: 1, ink: 10, drone: null, gold: 22, hints: ["16 HOLES. 10 INK.", "LOWER GROUND = INK BACK", "LET GO OF OLD GROUND"], doorTile: 22, dataTile: null },
  { number: 5, name: "SHADOW", wave: wave("1111111111111111"), leftLedge: 1, rightLedge: 1, ink: 28, drone: { kind: "sentry", x: 18, facing: LEFT }, gold: 11, hints: ["IT'S DEAF. MAKE SHADE.", "TALL BLOCKS STOP LIGHT", "MOVE, THEN SHADE AGAIN"], doorTile: 22, dataTile: null },
  { number: 6, name: "HEIST", wave: wave("1111110000111111"), leftLedge: 1, rightLedge: 1, ink: 24, drone: { kind: "listener", x: 15, facing: LEFT }, gold: 6, hints: ["GRAB DATA. GET BACK.", "LURE IT, THEN FILL", "LURE IT AGAIN TO LEAVE"], doorTile: 1, dataTile: 22 },
];

export function roomDef(number: number): RoomDef {
  const def = ROOMS[number - 1];
  if (!def) throw new Error(`No room ${number}`);
  return def;
}

export function roomTerrain(def: RoomDef): Terrain {
  return { wave: def.wave, leftLedge: def.leftLedge, rightLedge: def.rightLedge };
}

/** Column 1 to 16 → tile 4 to 19. */
export function tileOfColumn(column: number): number {
  return FIRST_COLUMN_TILE + column - 1;
}

/** Tile → column 1 to 16, or null on a ledge. */
export function columnOfTile(tile: number): number | null {
  const column = tile - FIRST_COLUMN_TILE + 1;
  return column >= 1 && column <= COLUMN_COUNT ? column : null;
}

/** Ground level at a tile. Outside the room it is Infinity: a wall that never ends. */
export function levelAt(terrain: Terrain, tile: number): number {
  if (tile < 0 || tile >= ROOM_WIDTH) return Infinity;
  const column = columnOfTile(tile);
  if (column === null) return tile < FIRST_COLUMN_TILE ? terrain.leftLedge : terrain.rightLedge;
  return terrain.wave[column - 1] ?? 0;
}

/** `?room=N` with N from 1 to 6 gives N. Anything else gives null. */
export function parseRoomParam(search: string): number | null {
  const value = new URLSearchParams(search).get("room");
  if (value === null || !/^[1-6]$/.test(value)) return null;
  return Number(value);
}
