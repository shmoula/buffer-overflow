/**
 * The failure screen: BUFFER OVERFLOW, FELL or SEEN, over a still picture of hex digits.
 * The picture is the only random thing in the game. It takes its random source as a
 * parameter, so it lives in drawing code and the rules stay deterministic.
 */

/** Colour numbers: 0 darkest, 1 dark, 2 light, 3 lightest. */
export interface HexCell {
  digit: string;
  background: 0 | 1;
  foreground: 2 | 3;
}

/** The picture as `columns` columns of `rows` cells. A column is full of digits or empty (null). */
export type HexPicture = (HexCell | null)[][];

const DIGITS = "0123456789ABCDEF";
/** Share of columns that carry digits; the rest let the frozen room show through. */
const FILLED_SHARE = 0.6;

export function failureLabel(status: "fell" | "seen"): "FELL" | "SEEN" {
  return status === "fell" ? "FELL" : "SEEN";
}

/** Make a new picture. `random` returns numbers from 0 up to but not including 1. */
export function hexPicture(columns: number, rows: number, random: () => number): HexPicture {
  const picture: HexPicture = [];
  for (let c = 0; c < columns; c++) {
    const filled = random() < FILLED_SHARE;
    const column: (HexCell | null)[] = [];
    for (let r = 0; r < rows; r++) {
      column.push(
        filled
          ? {
              digit: DIGITS[Math.floor(random() * 16)] ?? "0",
              background: random() < 0.5 ? 0 : 1,
              foreground: random() < 0.5 ? 2 : 3,
            }
          : null,
      );
    }
    picture.push(column);
  }
  return picture;
}
