/** Drawing the room and the arrow symbols. Only the four colours, hard pixel edges. */
import { ARROW_SIZE, arrowColumns } from "./arrow";
import { animatedWave, previewCommit } from "./commit";
import { hearsCommit } from "./drone";
import { inkUsed, shownWave } from "./editor";
import type { HexPicture } from "./failure";
import { DRONE_LEVEL, isLit } from "./light";
import type { Layout } from "./layout";
import { roomDef, tileOfColumn, COLUMN_COUNT, MAX_LEVEL, ROOM_HEIGHT, ROOM_WIDTH, levelAt } from "./room";
import { HACKER_HEIGHT, HACKER_WIDTH } from "./walk";
import { doorOpen, terrainOf, type WorldState } from "./world";

export const DARKEST = "#08281D";
export const DARK = "#436C40";
export const LIGHT = "#97C272";
export const LIGHTEST = "#D8FABD";

const COLORS: Record<string, string> = { O: DARKEST, B: DARK, H: DARK, L: LIGHTEST, E: DARKEST };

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
      rect(ctx, left + c * unitX, top + r * unitY, unitX, unitY, COLORS[ch] ?? DARKEST);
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

/**
 * The light cone: a lightest checkerboard from the drone to the bottom of the room.
 * Each square asks the light rule about its middle, so the picture is the rule.
 * Drawn before the ground, which covers the part below it.
 */
function drawLight(ctx: CanvasRenderingContext2D, state: WorldState, tile: number): void {
  const drone = state.drone;
  if (!drone) return;
  const terrain = terrainOf(state);
  const unit = Math.max(2, Math.round(tile / 8));
  const top = (ROOM_HEIGHT - DRONE_LEVEL) * tile;
  const columns = Math.ceil((ROOM_WIDTH * tile) / unit);
  const rows = Math.ceil((ROOM_HEIGHT * tile - top) / unit);
  for (let j = 0; j < rows; j++) {
    const y = ROOM_HEIGHT - (top + (j + 0.5) * unit) / tile;
    for (let i = 0; i < columns; i++) {
      if ((i + j) % 2 !== 0) continue;
      const x = ((i + 0.5) * unit) / tile;
      if (isLit(terrain, drone, { x, y })) rect(ctx, i * unit, top + j * unit, unit, unit, LIGHTEST);
    }
  }
}

/** A listener is a triangle with one eye and two antennae; a sentry is the same without antennae. */
function drawDrone(ctx: CanvasRenderingContext2D, state: WorldState, tile: number): void {
  const drone = state.drone;
  if (!drone) return;
  const def = roomDef(state.roomNumber).drone;
  const listener = def?.kind === "listener";
  const u = tile / 10;
  // Only the picture bobs: a listener moves by up to one pixel-unit, a sentry is perfectly still.
  const bob = listener ? Math.round(Math.sin(state.ticks / 15)) * u : 0;
  const cx = drone.x * tile;
  const cy = (ROOM_HEIGHT - DRONE_LEVEL) * tile + bob;
  // Triangle, apex up: 8 rows, widening by 1.2 units a row.
  for (let r = 0; r < 8; r++) {
    const w = (r + 1) * 1.2 * u;
    rect(ctx, cx - w / 2, cy - 5 * u + r * u, w, u, DARKEST);
  }
  rect(ctx, cx - u, cy - 0.5 * u, 2 * u, 2 * u, LIGHTEST); // eye
  rect(ctx, cx - 0.5 * u, cy, u, u, DARKEST); // pupil
  if (listener) {
    for (const side of [-1, 1]) {
      rect(ctx, cx + side * 1.5 * u - 0.5 * u, cy - 6 * u, u, 3 * u, DARKEST); // stem, joined to the body
      rect(ctx, cx + side * 2 * u - 0.5 * u, cy - 7 * u, u, u, DARKEST); // tip
    }
  }
  const by = cy - 17 * u;
  const lit = state.litTicks > 0;
  if (lit) {
    // "!" above the drone from the first moment the head is lit.
    const bx = cx - u;
    rect(ctx, bx, by, 2 * u, 5 * u, DARKEST);
    rect(ctx, bx, by + 6 * u, 2 * u, 2 * u, DARKEST);
  }
  if (drone.mode === "heard") {
    if (!lit) drawQuestion(ctx, cx, by, u, true);
  } else if (listener) {
    // While drawing: a hollow "?" when this drawing would be heard. Same rule as a real commit.
    // Above the "!" when both show.
    const preview = previewCommit(state);
    if (preview && hearsCommit(drone, preview.source, preview.reach)) {
      drawQuestion(ctx, cx, lit ? by - 9 * u : by, u, false);
    }
  }
}

/** "?" on a 5 × 7 grid of units, centred on `cx`. Solid when heard, an outline when only predicted. */
function drawQuestion(ctx: CanvasRenderingContext2D, cx: number, top: number, u: number, solid: boolean): void {
  const rows = ["01110", "10001", "00001", "00110", "00100", "00000", "00100"];
  const left = cx - 2.5 * u;
  const on = (c: number, r: number): boolean => rows[r]?.[c] === "1";
  const cells: [number, number][] = [];
  rows.forEach((row, r) => [...row].forEach((ch, c) => ch === "1" && cells.push([c, r])));
  for (const [c, r] of cells) {
    if (solid) {
      rect(ctx, left + c * u, top + r * u, u, u, DARKEST);
      continue;
    }
    // Hollow: a lightest-filled glyph with a darkest outline around it.
    for (const [dc, dr] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
      if (!on(c + dc, r + dr)) rect(ctx, left + (c + dc * 0.5) * u, top + (r + dr * 0.5) * u, u, u, DARKEST);
    }
  }
  if (!solid) {
    for (const [c, r] of cells) rect(ctx, left + c * u, top + r * u, u, u, LIGHTEST);
  }
}

/** A pixel checkerboard of darkest squares: the see-through look. */
function checkerboard(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, unit: number): void {
  for (let j = 0; j * unit < h; j++) {
    for (let i = 0; i * unit < w; i++) {
      if ((i + j) % 2 !== 0) continue;
      rect(ctx, x + i * unit, y + j * unit, Math.min(unit, w - i * unit), Math.min(unit, h - j * unit), DARKEST);
    }
  }
}

/** The drawing over the room: added ground as a checkerboard, removed ground as an outline. */
function drawPreview(ctx: CanvasRenderingContext2D, state: WorldState, tile: number): void {
  if (!state.drawing) return;
  const unit = Math.max(2, Math.round(tile / 8));
  const line = Math.max(2, Math.round(tile / 16));
  state.drawing.wave.forEach((level, index) => {
    const old = state.wave[index] ?? 0;
    if (level === old) return;
    const left = tileOfColumn(index + 1) * tile;
    const high = Math.max(level, old);
    const top = (ROOM_HEIGHT - high) * tile;
    const height = Math.abs(level - old) * tile;
    if (level > old) {
      checkerboard(ctx, left, top, tile, height, unit);
      return;
    }
    // Removed ground shows as air with an outline.
    rect(ctx, left, top, tile, height, LIGHT);
    rect(ctx, left, top, tile, line, DARKEST);
    rect(ctx, left, top + height - line, tile, line, DARKEST);
    rect(ctx, left, top, line, height, DARKEST);
    rect(ctx, left + tile - line, top, line, height, DARKEST);
  });
}

/** Two dashed vertical lines, floor to ceiling, at source − reach and source + reach. */
function drawReach(ctx: CanvasRenderingContext2D, state: WorldState, tile: number): void {
  const preview = previewCommit(state);
  if (!preview) return;
  const width = Math.max(2, Math.round(tile / 16));
  const dash = Math.max(4, Math.round(tile / 4));
  const height = ROOM_HEIGHT * tile;
  for (const x of [preview.source - preview.reach, preview.source + preview.reach]) {
    if (x < 0 || x > ROOM_WIDTH) continue;
    const left = Math.min(Math.round(x * tile) - Math.floor(width / 2), ROOM_WIDTH * tile - width);
    for (let y = 0; y < height; y += dash * 2) rect(ctx, Math.max(left, 0), y, width, Math.min(dash, height - y), DARKEST);
  }
}

/** Draw the whole room. `ctx` is already scaled so that one unit is one CSS pixel. */
export function drawRoom(ctx: CanvasRenderingContext2D, state: WorldState, tile: number): void {
  ctx.imageSmoothingEnabled = false;
  rect(ctx, 0, 0, ROOM_WIDTH * tile, ROOM_HEIGHT * tile, LIGHT);

  // The light follows the rules, which use the new levels at once.
  drawLight(ctx, state, tile);
  // Only the picture glides over 0.2 s.
  const terrain = { ...terrainOf(state), wave: animatedWave(state) };
  const edge = Math.max(2, Math.round(tile / 8));
  for (let t = 0; t < ROOM_WIDTH; t++) {
    const level = levelAt(terrain, t);
    if (level <= 0) continue; // a hole: open to the bottom edge
    const top = (ROOM_HEIGHT - level) * tile;
    rect(ctx, t * tile, top, tile, level * tile, DARKEST);
    rect(ctx, t * tile, top, tile, edge, LIGHTEST);
  }

  drawPreview(ctx, state, tile);
  drawReach(ctx, state, tile);
  drawDoor(ctx, state, tile);
  drawData(ctx, state, tile);

  const ground = levelAt(terrain, Math.floor(state.x)); // animated, so the hacker rides along
  let bottom = (ROOM_HEIGHT - ground) * tile;
  if (state.status === "fell") {
    // Over a hole: fall out of the bottom of the room.
    const seconds = state.failTicks / 60;
    bottom += tile * 14 * seconds * seconds;
  }
  drawHacker(ctx, state, tile, bottom);
  drawDrone(ctx, state, tile);
}

const PALETTE = [DARKEST, DARK, LIGHT, LIGHTEST] as const;

/** Draw the failure picture once: one hex digit per tile. Empty columns stay clear so the room shows. */
export function drawHexPicture(ctx: CanvasRenderingContext2D, picture: HexPicture, tile: number): void {
  ctx.imageSmoothingEnabled = false;
  ctx.font = `${Math.max(12, Math.round(tile * 0.6))}px "Press Start 2P", monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  picture.forEach((column, c) => {
    column.forEach((cell, r) => {
      if (!cell) return;
      rect(ctx, c * tile, r * tile, tile, tile, PALETTE[cell.background]);
      ctx.fillStyle = PALETTE[cell.foreground];
      ctx.fillText(cell.digit, (c + 0.5) * tile, (r + 0.5) * tile);
    });
  });
}

/**
 * Draw the editor: the ink bar, then 16 columns of 8 rows and a thin base strip.
 * Filled cells are light and empty cells dark. The strip is light when a column is at level 0.
 */
export function drawEditor(ctx: CanvasRenderingContext2D, state: WorldState, layout: Layout): void {
  ctx.imageSmoothingEnabled = false;
  const shown = shownWave(state);
  const { column, row, inkBar } = layout;
  const gridHeight = row * MAX_LEVEL;
  rect(ctx, 0, 0, layout.editorWidth, layout.editorHeight, DARKEST);

  for (let c = 0; c < COLUMN_COUNT; c++) {
    const level = shown[c] ?? 0;
    const left = inkBar + c * column;
    for (let r = 0; r < MAX_LEVEL; r++) {
      const filled = MAX_LEVEL - r <= level;
      rect(ctx, left + 1, r * row + 1, column - 2, row - 2, filled ? LIGHT : DARK);
    }
    rect(ctx, left + 1, gridHeight + 2, column - 2, layout.editorHeight - gridHeight - 4, level === 0 ? LIGHT : DARK);
  }

  // The ink bar fills from the bottom with the share of the ink used.
  const ink = roomDef(state.roomNumber).ink;
  const barWidth = inkBar - 12;
  rect(ctx, 4, 0, barWidth, gridHeight, DARK);
  const filledHeight = Math.round((gridHeight * Math.min(inkUsed(shown), ink)) / ink);
  rect(ctx, 4, gridHeight - filledHeight, barWidth, filledHeight, LIGHTEST);

  if (state.lock > 0) drawLocked(ctx, layout, gridHeight);
}

/** The tutorial's ghost hand: a pointing hand, fingertip on the middle of the bottom row of `column`. */
export function drawHand(ctx: CanvasRenderingContext2D, layout: Layout, column: number, down: boolean): void {
  const rows = [
    ".OOOOOO.",
    "OLLLLLLO",
    "OLLLLLLO",
    "OLLLLLLO",
    ".OLLLLO.",
    "..OLLO..",
    "..OLLO..",
    "..OLLO..",
    "..OLLO..",
    "...OO...",
  ];
  const unit = Math.max(2, Math.round(layout.row / 6));
  const tipX = layout.inkBar + (column - 0.5) * layout.column;
  const tipY = MAX_LEVEL * layout.row - layout.row / 2 + (down ? unit : 0) + unit * 2;
  const left = tipX - 4 * unit;
  const top = tipY - rows.length * unit;
  rows.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === "O") rect(ctx, left + c * unit, top + r * unit, unit, unit, DARKEST);
      else if (ch === "L") rect(ctx, left + c * unit, top + r * unit, unit, unit, LIGHTEST);
    }
  });
}

/** LOCKED across the grid: a dark checkerboard over the columns and a solid band with the word. */
function drawLocked(ctx: CanvasRenderingContext2D, layout: Layout, gridHeight: number): void {
  const left = layout.inkBar;
  const width = layout.column * COLUMN_COUNT;
  checkerboard(ctx, left, 0, width, gridHeight, 4);
  const bandHeight = layout.row * 2;
  const top = Math.round((gridHeight - bandHeight) / 2);
  rect(ctx, left, top, width, bandHeight, DARKEST);
  ctx.fillStyle = LIGHTEST;
  ctx.font = `${layout.font}px "Press Start 2P", monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("LOCKED", Math.round(left + width / 2), Math.round(top + bandHeight / 2));
}

/**
 * Draw ◀ or ▶ on a small canvas, one canvas pixel per logical pixel.
 * On a computer the arrow sits on a key cap, to show which key walks.
 */
export function drawArrow(canvas: HTMLCanvasElement, direction: -1 | 1, keyCap: boolean): void {
  const size = ARROW_SIZE;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, size, size);
  const midY = size / 2;
  ctx.fillStyle = LIGHTEST;
  if (keyCap) {
    ctx.fillRect(0, 0, size, 1);
    ctx.fillRect(0, size - 1, size, 1);
    ctx.fillRect(0, 0, 1, size);
    ctx.fillRect(size - 1, 0, 1, size);
  }
  for (const { x, height } of arrowColumns(direction, keyCap)) {
    ctx.fillRect(x, Math.round(midY - height / 2), 1, height);
  }
}

/** The pause symbol (two bars) on a 16 × 16 canvas. */
export function drawPause(canvas: HTMLCanvasElement): void {
  canvas.width = ARROW_SIZE;
  canvas.height = ARROW_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, ARROW_SIZE, ARROW_SIZE);
  ctx.fillStyle = LIGHTEST;
  ctx.fillRect(4, 3, 3, 10);
  ctx.fillRect(9, 3, 3, 10);
}

/** The restart symbol (a circular arrow) on a 16 × 16 canvas. */
export function drawRestart(canvas: HTMLCanvasElement): void {
  canvas.width = ARROW_SIZE;
  canvas.height = ARROW_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, ARROW_SIZE, ARROW_SIZE);
  ctx.fillStyle = LIGHTEST;
  // A ring open at the top right, with an arrow head pointing clockwise.
  ctx.fillRect(6, 3, 4, 1);
  ctx.fillRect(4, 4, 2, 1);
  ctx.fillRect(3, 5, 1, 2);
  ctx.fillRect(2, 7, 1, 2);
  ctx.fillRect(3, 9, 1, 2);
  ctx.fillRect(4, 11, 2, 1);
  ctx.fillRect(6, 12, 4, 1);
  ctx.fillRect(10, 11, 2, 1);
  ctx.fillRect(12, 9, 1, 2);
  ctx.fillRect(13, 7, 1, 2);
  // Arrow head at the top right.
  ctx.fillRect(10, 1, 1, 5);
  ctx.fillRect(11, 2, 1, 3);
  ctx.fillRect(12, 3, 1, 1);
  ctx.fillRect(9, 3, 1, 1);
}

/** The speaker symbol on a 16 × 16 canvas, with a cross when the sound is off. */
export function drawSpeaker(canvas: HTMLCanvasElement, on: boolean): void {
  canvas.width = ARROW_SIZE;
  canvas.height = ARROW_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, ARROW_SIZE, ARROW_SIZE);
  ctx.fillStyle = LIGHTEST;
  ctx.fillRect(2, 6, 3, 4);
  for (let i = 0; i < 4; i++) ctx.fillRect(5 + i, 6 - i, 1, 4 + i * 2);
  if (on) {
    ctx.fillRect(11, 6, 1, 4);
    ctx.fillRect(13, 4, 1, 8);
  } else {
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(11 + i, 6 + i, 1, 1);
      ctx.fillRect(11 + i, 9 - i, 1, 1);
    }
  }
}
