/** Drawing the room and the arrow symbols. Only the four colours, hard pixel edges. */
import { roomDef, ROOM_HEIGHT, ROOM_WIDTH, levelAt } from "./room";
import { HACKER_HEIGHT, HACKER_WIDTH } from "./walk";
import { doorOpen, terrainOf, type WorldState } from "./world";

export const DARKEST = "#08281D";
export const DARK = "#436C40";
export const LIGHT = "#97C272";
export const LIGHTEST = "#D8FABD";

const COLORS: Record<string, string> = { O: DARKEST, B: DARK, H: DARK, L: LIGHTEST };

/** 8 × 15 pixels: O outline, H hood, L face, E eye, B body. Facing right. */
const HEAD = [
  "..OOOO..",
  ".OHHHHO.",
  "OHHHHHHO",
  "OHLLLLHO",
  "OHLLLEHO",
  "OHLLLLHO",
  ".OHHHHO.",
  "..OBBO..",
  ".OBBBBO.",
  "OBBBBBBO",
  "OBBOOBBO",
  ".OBBBBO.",
];
const LEGS: Record<"stand" | "stepA" | "stepB", string[]> = {
  stand: [".OBOOBO.", ".OBOOBO.", ".OOOOOO."],
  stepA: [".OBOOBO.", "OBO..OBO", "OOO..OOO"],
  stepB: [".OBOOBO.", "..OBBO..", "..OOOO.."],
};

function rect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  const left = Math.round(x);
  const top = Math.round(y);
  ctx.fillRect(left, top, Math.round(x + w) - left, Math.round(y + h) - top);
}

function drawSprite(
  ctx: CanvasRenderingContext2D,
  rows: readonly string[],
  left: number,
  top: number,
  unitX: number,
  unitY: number,
  flip: boolean,
): void {
  const width = rows[0]?.length ?? 0;
  rows.forEach((row, r) => {
    for (let c = 0; c < width; c++) {
      const ch = row[flip ? width - 1 - c : c];
      if (!ch || ch === ".") continue;
      rect(ctx, left + c * unitX, top + r * unitY, unitX, unitY, ch === "E" ? DARKEST : (COLORS[ch] ?? DARKEST));
    }
  });
}

function drawHacker(ctx: CanvasRenderingContext2D, state: WorldState, tile: number, bottom: number): void {
  const left = (state.x - HACKER_WIDTH / 2) * tile;
  const unitX = (HACKER_WIDTH * tile) / 8;
  const unitY = (HACKER_HEIGHT * tile) / 15;
  const top = bottom - HACKER_HEIGHT * tile;
  const phase = state.walking ? (Math.floor(state.x * 4) % 2 === 0 ? "stepA" : "stepB") : "stand";
  const flip = state.facing === -1;
  drawSprite(ctx, [...HEAD, ...LEGS[phase]], left, top, unitX, unitY, flip);
}

function drawDoor(ctx: CanvasRenderingContext2D, state: WorldState, tile: number): void {
  const def = roomDef(state.roomNumber);
  const ground = levelAt(terrainOf(state), def.doorTile);
  const left = def.doorTile * tile;
  const top = (ROOM_HEIGHT - ground - 2) * tile;
  const open = doorOpen(state);
  rect(ctx, left + tile * 0.1, top, tile * 0.8, tile * 2, DARKEST);
  rect(ctx, left + tile * 0.2, top + tile * 0.1, tile * 0.6, tile * 1.9, open ? LIGHTEST : DARK);
  if (!open) rect(ctx, left + tile * 0.6, top + tile * 1.0, tile * 0.1, tile * 0.2, LIGHTEST);
}

function drawData(ctx: CanvasRenderingContext2D, state: WorldState, tile: number): void {
  const def = roomDef(state.roomNumber);
  if (def.dataTile === null || state.dataTaken) return;
  const ground = levelAt(terrainOf(state), def.dataTile);
  const u = tile / 10;
  const left = def.dataTile * tile + tile * 0.2;
  const top = (ROOM_HEIGHT - ground) * tile - 7 * u;
  rect(ctx, left, top, 6 * u, 6 * u, DARKEST); // disk
  rect(ctx, left + u, top, 4 * u, 3 * u, LIGHTEST); // shutter
  rect(ctx, left + 3.2 * u, top + 0.6 * u, 0.8 * u, 1.8 * u, DARKEST); // shutter slot
  rect(ctx, left + u, top + 3.6 * u, 4 * u, 2 * u, DARK); // label
}

/** Draw the whole room. `ctx` is already scaled so that one unit is one CSS pixel. */
export function drawRoom(ctx: CanvasRenderingContext2D, state: WorldState, tile: number): void {
  ctx.imageSmoothingEnabled = false;
  rect(ctx, 0, 0, ROOM_WIDTH * tile, ROOM_HEIGHT * tile, LIGHT);

  const terrain = terrainOf(state);
  const edge = Math.max(2, Math.round(tile / 8));
  for (let t = 0; t < ROOM_WIDTH; t++) {
    const level = levelAt(terrain, t);
    if (level <= 0) continue; // a hole: open to the bottom edge
    const top = (ROOM_HEIGHT - level) * tile;
    rect(ctx, t * tile, top, tile, level * tile, DARKEST);
    rect(ctx, t * tile, top, tile, edge, LIGHTEST);
  }

  drawDoor(ctx, state, tile);
  drawData(ctx, state, tile);

  const ground = levelAt(terrain, Math.floor(state.x));
  let bottom = (ROOM_HEIGHT - ground) * tile;
  if (state.status === "fell") {
    // Over a hole: fall out of the bottom of the room.
    const seconds = state.failTicks / 60;
    bottom += tile * 14 * seconds * seconds;
  }
  drawHacker(ctx, state, tile, bottom);
}

/**
 * Draw ◀ or ▶ on a small canvas, one canvas pixel per logical pixel.
 * On a computer the arrow sits on a key cap, to show which key walks.
 */
export function drawArrow(canvas: HTMLCanvasElement, direction: -1 | 1, keyCap: boolean): void {
  const size = 16;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, size, size);
  const half = keyCap ? 3 : 5;
  const reach = keyCap ? 5 : 8;
  const midY = size / 2;
  const tip = size / 2 + (direction * reach) / 2;
  ctx.fillStyle = LIGHTEST;
  if (keyCap) {
    ctx.fillRect(0, 0, size, 1);
    ctx.fillRect(0, size - 1, size, 1);
    ctx.fillRect(0, 0, 1, size);
    ctx.fillRect(size - 1, 0, 1, size);
  }
  for (let i = 0; i < reach; i++) {
    const h = Math.round((half * (reach - 1 - i)) / (reach - 1)) * 2 + 1;
    const x = direction === 1 ? tip - 1 - i : tip + i;
    ctx.fillRect(Math.round(x), Math.round(midY - h / 2), 1, h);
  }
}
