import { describe, expect, test } from "vitest";
import { failureLabel, hexPicture } from "../src/failure";

/** A small repeatable random source, so the picture can be checked without real randomness. */
function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

describe("failure screen", () => {
  test("the label is FELL or SEEN", () => {
    expect(failureLabel("fell")).toBe("FELL");
    expect(failureLabel("seen")).toBe("SEEN");
  });

  test("the picture is columns of hex digits in the four colours", () => {
    const picture = hexPicture(24, 12, seeded(1));
    expect(picture).toHaveLength(24);
    const cells = picture.flat().filter((cell) => cell !== null);
    expect(cells.length).toBeGreaterThan(0);
    for (const cell of cells) {
      expect(cell!.digit).toMatch(/^[0-9A-F]$/);
      expect([0, 1]).toContain(cell!.background);
      expect([2, 3]).toContain(cell!.foreground);
    }
    // A column is either full of digits or empty.
    for (const column of picture) {
      expect(column).toHaveLength(12);
      const filled = column.filter((cell) => cell !== null).length;
      expect([0, 12]).toContain(filled);
    }
    expect(picture.some((column) => column[0] === null)).toBe(true);
    expect(picture.some((column) => column[0] !== null)).toBe(true);
  });

  test("the same random source makes the same picture, another makes a new one", () => {
    expect(hexPicture(24, 12, seeded(7))).toEqual(hexPicture(24, 12, seeded(7)));
    expect(hexPicture(24, 12, seeded(7))).not.toEqual(hexPicture(24, 12, seeded(8)));
  });
});
