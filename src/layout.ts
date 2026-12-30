/** Sizes for the two layouts, from the window size. Plain numbers in CSS pixels. */
import { COLUMN_COUNT, ROOM_HEIGHT, ROOM_WIDTH } from "./room";

export interface Layout {
  mode: "phone" | "computer";
  /** Pixels per room tile. */
  tile: number;
  /** Pixels per editor column. */
  column: number;
  /** Pixels per editor row. */
  row: number;
  /** Width of the ink bar to the left of the editor columns. */
  inkBar: number;
  /** Text size. */
  font: number;
  roomWidth: number;
  roomHeight: number;
  /** The space the editor will fill: ink bar and 16 columns wide, 8 rows and the base strip tall. */
  editorWidth: number;
  editorHeight: number;
}

const EDITOR_ROWS = 8;
const BASE_STRIP = 8;

export function layoutFor(width: number, height: number): Layout {
  const phone = height > width;
  const tile = phone ? Math.max(1, Math.floor(width / ROOM_WIDTH)) : 40;
  // On a computer each editor column sits exactly under its room column.
  const column = phone ? (width >= 390 ? 22 : 20) : tile;
  const row = phone ? column : 24;
  const inkBar = phone ? 32 : 24;
  return {
    mode: phone ? "phone" : "computer",
    tile,
    column,
    row,
    inkBar,
    font: phone ? 12 : 16,
    roomWidth: tile * ROOM_WIDTH,
    roomHeight: tile * ROOM_HEIGHT,
    editorWidth: inkBar + column * COLUMN_COUNT,
    editorHeight: row * EDITOR_ROWS + BASE_STRIP,
  };
}
