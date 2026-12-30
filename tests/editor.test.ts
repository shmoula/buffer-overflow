import { describe, expect, test } from "vitest";
import { ROOMS } from "../src/room";
import {
  cancelDrawing,
  dragEditor,
  editorColumnAt,
  editorLevelAt,
  inkUsed,
  occupiedColumn,
  pressEditor,
  releaseEditor,
  shownWave,
} from "../src/editor";
import { advance, startRoom, type WorldState } from "../src/world";

const ROOM1 = ROOMS[0]!.wave;

function levels(state: WorldState): readonly number[] {
  return shownWave(state);
}

describe("pressing in the editor", () => {
  test("starts a drawing, freezes the world and leaves the room's wave alone", () => {
    const s = pressEditor(startRoom(1), 7, 1);
    expect(s.drawing).not.toBeNull();
    expect(s.frozen).toBe(true);
    expect(s.wave).toEqual(ROOM1);
    expect(levels(s)[6]).toBe(1);
  });

  test("freezes the hacker and the clock", () => {
    const s = pressEditor(startRoom(1), 7, 1);
    const later = advance(s, 2, { dir: 1 });
    expect(later.x).toBe(s.x);
    expect(later.ticks).toBe(s.ticks);
  });

  test("is ignored once the hacker fell or the room is cleared", () => {
    const fell = { ...startRoom(1), status: "fell" as const };
    const cleared = { ...startRoom(1), status: "cleared" as const };
    expect(pressEditor(fell, 7, 1)).toBe(fell);
    expect(pressEditor(cleared, 7, 1)).toBe(cleared);
  });

  test("is ignored while the editor is locked", () => {
    const locked = { ...startRoom(1), lock: 0.5 };
    expect(pressEditor(locked, 7, 1)).toBe(locked);
  });
});

describe("dragging", () => {
  test("sets each column passed to the row under the pointer", () => {
    let s = pressEditor(startRoom(1), 7, 1);
    s = dragEditor(s, 8, 1);
    expect(levels(s).slice(6, 10)).toEqual([1, 1, 0, 0]);
  });

  test("a fast drag fills in the columns between, to the right and to the left", () => {
    let s = pressEditor(startRoom(1), 7, 1);
    s = dragEditor(s, 10, 1);
    expect(levels(s).slice(6, 10)).toEqual([1, 1, 1, 1]);

    let t = pressEditor(startRoom(1), 10, 1);
    t = dragEditor(t, 7, 1);
    expect(levels(t).slice(6, 10)).toEqual([1, 1, 1, 1]);
  });

  test("moving to the next column at another row leaves the column just left as it was", () => {
    let s = pressEditor(startRoom(1), 7, 1);
    s = dragEditor(s, 8, 3);
    expect(levels(s).slice(6, 8)).toEqual([1, 3]);
    s = dragEditor(s, 7, 2);
    expect(levels(s).slice(6, 8)).toEqual([2, 3]);
  });

  test("a drag can lower columns, down to level 0", () => {
    const s = pressEditor(startRoom(1), 1, 0);
    expect(levels(s)[0]).toBe(0);
  });

  test("a new press after letting go does not fill in from the old spot", () => {
    let s = pressEditor(startRoom(1), 7, 1);
    s = releaseEditor(s);
    s = pressEditor(s, 10, 1);
    expect(levels(s).slice(6, 10)).toEqual([1, 0, 0, 1]);
  });

  test("releasing keeps the drawing and keeps time frozen", () => {
    const s = releaseEditor(pressEditor(startRoom(1), 7, 1));
    expect(s.drawing).not.toBeNull();
    expect(s.frozen).toBe(true);
    expect(levels(s)[6]).toBe(1);
  });

  test("dragging past the sides lands on column 1 or 16", () => {
    expect(editorColumnAt(-300, 22)).toBe(1);
    expect(editorColumnAt(0, 22)).toBe(1);
    expect(editorColumnAt(22 * 16 - 1, 22)).toBe(16);
    expect(editorColumnAt(5000, 22)).toBe(16);
    expect(editorColumnAt(22 * 3 + 5, 22)).toBe(4);
  });
});

describe("the row under the pointer", () => {
  test("row 1 is the bottom row, row 8 the top", () => {
    expect(editorLevelAt(8 * 24 - 1, 24)).toBe(1);
    expect(editorLevelAt(7 * 24 + 1, 24)).toBe(1);
    expect(editorLevelAt(0, 24)).toBe(8);
  });

  test("the base strip or lower is level 0, above the top row is level 8", () => {
    expect(editorLevelAt(8 * 24 + 1, 24)).toBe(0);
    expect(editorLevelAt(8 * 24 + 500, 24)).toBe(0);
    expect(editorLevelAt(-20, 24)).toBe(8);
  });
});

describe("ink", () => {
  test("counts the levels of all columns", () => {
    expect(inkUsed(ROOM1)).toBe(12);
  });

  test("a drag that would go over the ink raises the column only as far as the ink allows", () => {
    const s = pressEditor(startRoom(1), 7, 8);
    expect(levels(s)[6]).toBe(4);
    expect(inkUsed(levels(s))).toBe(16);
  });

  test("with no ink left a column does not rise at all", () => {
    let s = pressEditor(startRoom(1), 7, 4);
    s = releaseEditor(s);
    s = pressEditor(s, 8, 3);
    expect(levels(s)[7]).toBe(0);
    expect(inkUsed(levels(s))).toBe(16);
  });

  test("lowering gives ink back at once", () => {
    let s = pressEditor(startRoom(1), 7, 4);
    s = releaseEditor(s);
    s = pressEditor(s, 1, 0);
    expect(inkUsed(levels(s))).toBe(15);
    s = releaseEditor(s);
    s = pressEditor(s, 7, 5);
    expect(levels(s)[6]).toBe(5);
  });
});

describe("the column the hacker stands on", () => {
  const standing: WorldState = { ...startRoom(1), x: 5.5 };

  test("is the column under the hacker's middle, none on a ledge", () => {
    expect(occupiedColumn(5.5)).toBe(2);
    expect(occupiedColumn(1.5)).toBeNull();
    expect(occupiedColumn(21.5)).toBeNull();
  });

  test("can't go below level 1 in the drawing", () => {
    const s = pressEditor(standing, 2, 0);
    expect(levels(s)[1]).toBe(1);
  });

  test("can't go below level 1 when a fast drag passes over it", () => {
    let s = pressEditor(standing, 1, 0);
    s = dragEditor(s, 4, 0);
    expect(levels(s).slice(0, 4)).toEqual([0, 1, 0, 0]);
  });

  test("can still go up", () => {
    const s = pressEditor(standing, 2, 3);
    expect(levels(s)[1]).toBe(3);
  });
});

describe("cancel", () => {
  test("throws the drawing away, restores the wave and restarts time", () => {
    let s = pressEditor(startRoom(1), 7, 1);
    s = dragEditor(s, 10, 1);
    const back = cancelDrawing(s);
    expect(back.drawing).toBeNull();
    expect(back.frozen).toBe(false);
    expect(back.wave).toEqual(ROOM1);
    expect(shownWave(back)).toEqual(ROOM1);
  });

  test("with no drawing changes nothing", () => {
    const s = startRoom(1);
    expect(cancelDrawing(s)).toBe(s);
  });

  test("time runs again afterwards", () => {
    const back = cancelDrawing(pressEditor(startRoom(1), 7, 1));
    expect(advance(back, 1, { dir: 1 }).x).toBeGreaterThan(back.x);
  });
});
