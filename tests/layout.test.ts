import { describe, expect, test } from "vitest";
import { layoutFor } from "../src/layout";

describe("computer layout (wider than tall)", () => {
  test("1280×800: 40 px per tile, room 960×480, columns under room columns", () => {
    const l = layoutFor(1280, 800);
    expect(l.mode).toBe("computer");
    expect(l.tile).toBe(40);
    expect(l.roomWidth).toBe(960);
    expect(l.roomHeight).toBe(480);
    expect(l.column).toBe(l.tile);
    expect(l.font).toBeGreaterThanOrEqual(16);
  });

  test("larger windows keep 40 px per tile", () => {
    expect(layoutFor(2560, 1440).tile).toBe(40);
  });

  test("a square window counts as computer", () => {
    expect(layoutFor(800, 800).mode).toBe("computer");
  });
});

describe("phone layout (taller than wide)", () => {
  test("390×844: 16 px per tile, 22 px per column", () => {
    const l = layoutFor(390, 844);
    expect(l.mode).toBe("phone");
    expect(l.tile).toBe(16);
    expect(l.column).toBe(22);
    expect(l.font).toBeGreaterThanOrEqual(12);
  });

  test("below 390 wide the columns are 20 px", () => {
    expect(layoutFor(389, 800).column).toBe(20);
    expect(layoutFor(360, 640).column).toBe(20);
  });

  test("editor and ink bar fit the width at 360 and 390", () => {
    for (const [w, h] of [[360, 640], [390, 844]] as const) {
      const l = layoutFor(w, h);
      expect(l.editorWidth).toBeLessThanOrEqual(w);
      expect(l.roomWidth).toBeLessThanOrEqual(w);
    }
  });

  test("everything fits the height without scrolling at 360×640 and 390×844", () => {
    // top bar 40 + hint 32 + room + editor + buttons 56 + paddings 40
    for (const [w, h] of [[360, 640], [390, 844]] as const) {
      const l = layoutFor(w, h);
      expect(40 + 32 + l.roomHeight + l.editorHeight + 56 + 40).toBeLessThanOrEqual(h);
    }
  });
});
