import { describe, expect, test } from "vitest";
import { animatedWave, commitDrawing, noiseOf, previewCommit, reachOf, sourceOf } from "../src/commit";
import { cancelDrawing, pressEditor, releaseEditor } from "../src/editor";
import { startRoom, stepWorld, type WorldState } from "../src/world";
import { setColumnsAndCommit } from "./helpers/play";

const IDLE = { dir: 0 } as const;

function draw(state: WorldState, columns: ReadonlyArray<readonly [number, number]>): WorldState {
  let s = state;
  for (const [column, level] of columns) s = releaseEditor(pressEditor(s, column, level));
  return s;
}

describe("noise", () => {
  test("is the sum of |old − new| over all columns", () => {
    expect(noiseOf([1, 1, 1], [3, 1, 0])).toBe(3);
  });

  test("raising and lowering by the same amount count the same", () => {
    expect(noiseOf([2, 2], [5, 2])).toBe(noiseOf([5, 2], [2, 2]));
    expect(noiseOf([2, 2], [3, 1])).toBe(2);
  });

  test("the room adds up all commits", () => {
    let s = startRoom(2);
    s = setColumnsAndCommit(s, [[1, 3]]);
    s = setColumnsAndCommit(s, [[1, 1]]);
    expect(s.noise).toBe(4);
  });

  test("a restart sets room noise to 0", () => {
    const committed = setColumnsAndCommit(startRoom(2), [[16, 3]]);
    expect(committed.noise).toBe(2);
    expect(startRoom(2).noise).toBe(0);
  });
});

describe("source and reach", () => {
  const flat = Array<number>(16).fill(1);

  test("source is the weighted average middle x of the changed columns", () => {
    // Column 1 is tile 4 (middle 4.5). Column 3 is tile 6 (6.5), changed by 3.
    const wave = [...flat];
    wave[0] = 2;
    wave[2] = 4;
    expect(sourceOf(flat, wave)).toBeCloseTo((1 * 4.5 + 3 * 6.5) / 4, 10);
  });

  test("nothing changed gives no source", () => {
    expect(sourceOf(flat, flat)).toBeNull();
  });

  test("the spec's examples: noise 1 → 1.5, 6 → 4, 16 → 9", () => {
    expect(reachOf(1)).toBe(1.5);
    expect(reachOf(6)).toBe(4);
    expect(reachOf(16)).toBe(9);
  });

  test("the preview shows noise, source and reach of the drawing", () => {
    const s = draw(startRoom(2), [[5, 4]]);
    expect(previewCommit(s)).toEqual({ noise: 3, source: 8.5, reach: 2.5 });
  });

  test("no preview without a drawing or without a change", () => {
    expect(previewCommit(startRoom(2))).toBeNull();
    expect(previewCommit(draw(startRoom(2), [[5, 1]]))).toBeNull();
  });
});

describe("committing", () => {
  test("applies the whole drawing in one step and restarts time", () => {
    const drawn = draw(startRoom(2), [[5, 3], [6, 2]]);
    expect(drawn.frozen).toBe(true);
    const s = commitDrawing(drawn);
    expect(s.wave[4]).toBe(3);
    expect(s.wave[5]).toBe(2);
    expect(s.drawing).toBeNull();
    expect(s.frozen).toBe(false);
    expect(s.noise).toBe(3);
  });

  test("a wave that is unchanged acts like cancel: no noise, no lock", () => {
    const back = draw(draw(startRoom(2), [[5, 3]]), [[5, 1]]);
    expect(back.drawing).not.toBeNull();
    const s = commitDrawing(back);
    expect(s).toEqual(cancelDrawing(back));
    expect(s.noise).toBe(0);
    expect(s.lock).toBe(0);
    expect(s.frozen).toBe(false);
  });

  test("without a drawing nothing happens", () => {
    const s = startRoom(1);
    expect(commitDrawing(s)).toBe(s);
  });

  test("the hacker standing on a column rides it at once", () => {
    const standing = { ...startRoom(2), x: 4.5 };
    const s = commitDrawing(draw(standing, [[1, 4]]));
    expect(s.wave[0]).toBe(4);
    expect(s.x).toBe(4.5);
  });
});

describe("the lock", () => {
  test("lasts 1 s of world time and ignores presses meanwhile", () => {
    const s0 = commitDrawing(draw(startRoom(2), [[5, 2]]));
    expect(s0.lock).toBe(1);
    expect(pressEditor(s0, 6, 3)).toBe(s0);
    let s = s0;
    for (let i = 0; i < 59; i++) s = stepWorld(s, IDLE);
    expect(s.lock).toBeGreaterThan(0);
    expect(pressEditor(s, 6, 3)).toBe(s);
    s = stepWorld(s, IDLE);
    expect(s.lock).toBe(0);
    expect(pressEditor(s, 6, 3).drawing).not.toBeNull();
  });

  test("the hacker can walk during the lock", () => {
    let s = commitDrawing(draw(startRoom(2), [[16, 2]]));
    for (let i = 0; i < 30; i++) s = stepWorld(s, { dir: 1 });
    expect(s.x).toBeCloseTo(3.5, 5);
    expect(s.lock).toBeGreaterThan(0);
  });

  test("the lock does not run while frozen", () => {
    const s = { ...commitDrawing(draw(startRoom(2), [[16, 2]])), frozen: true };
    expect(stepWorld(s, IDLE).lock).toBe(1);
  });
});

describe("the change animation", () => {
  test("drawn columns glide to the new level over 0.2 s, while the rules see it at once", () => {
    let s = commitDrawing(draw(startRoom(2), [[5, 3]]));
    expect(s.wave[4]).toBe(3);
    expect(animatedWave(s)[4]).toBe(1);
    for (let i = 0; i < 6; i++) s = stepWorld(s, IDLE);
    expect(animatedWave(s)[4]).toBeCloseTo(2, 6);
    for (let i = 0; i < 6; i++) s = stepWorld(s, IDLE);
    expect(animatedWave(s)[4]).toBe(3);
    expect(s.change).toBeNull();
  });

  test("a room cleared mid-glide shows the final levels", () => {
    let s = { ...startRoom(2), x: 21.97 };
    s = commitDrawing(draw(s, [[5, 3]]));
    expect(s.change).not.toBeNull();
    s = stepWorld(s, { dir: 1 });
    expect(s.status).toBe("cleared");
    expect(s.change).toBeNull();
    expect(animatedWave(s)[4]).toBe(3);
  });
});
