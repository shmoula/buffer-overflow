import { describe, expect, test } from "vitest";
import { arrowColumns } from "../src/arrow";

describe("walk button arrows", () => {
  for (const keyCap of [false, true]) {
    test(`◀ points left and ▶ points right (key cap ${keyCap})`, () => {
      for (const direction of [-1, 1] as const) {
        const columns = arrowColumns(direction, keyCap);
        const tip = columns.at(0)!;
        const base = columns.at(-1)!;
        expect(tip.height).toBe(1);
        expect(base.height).toBeGreaterThan(tip.height);
        // The tip is on the side the arrow points to.
        expect(Math.sign(tip.x - base.x)).toBe(direction);
      }
    });
  }
});
