import { describe, expect, test } from "vitest";
import type { Terrain } from "../src/room";
import { HACKER_HEIGHT, HACKER_WIDTH, isOverHole, settle, walk } from "../src/walk";

/** A terrain from 16 wave digits and two ledge levels. */
function terrain(digits: string, left = 1, right = 1): Terrain {
  return { wave: [...digits].map(Number), leftLedge: left, rightLedge: right };
}

const FLAT = "1111111111111111";
const STEP = 1 / 60;

/** Walk for a number of seconds in 1/60 s steps. */
function walkFor(t: Terrain, x: number, dir: -1 | 1, seconds: number): number {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) x = walk(t, x, dir, STEP);
  return x;
}

describe("walking", () => {
  test("the hacker is 0.8 wide and 1.5 tall", () => {
    expect(HACKER_WIDTH).toBe(0.8);
    expect(HACKER_HEIGHT).toBe(1.5);
  });

  test("walks 4 tiles per second", () => {
    const t = terrain(FLAT);
    expect(walkFor(t, 5.5, 1, 1)).toBeCloseTo(9.5, 6);
    expect(walkFor(t, 9.5, -1, 0.5)).toBeCloseTo(7.5, 6);
  });

  test("no direction means no movement", () => {
    expect(walk(terrain(FLAT), 5.5, 0, 1)).toBe(5.5);
  });

  test("stands on the tile under their middle", () => {
    const t = terrain("0111111111111111");
    expect(isOverHole(t, 4.0)).toBe(true);
    expect(isOverHole(t, 4.99)).toBe(true);
    expect(isOverHole(t, 5.0)).toBe(false);
    expect(isOverHole(t, 3.99)).toBe(false);
  });
});

describe("steps and walls", () => {
  test("walks up a step of 1", () => {
    const t = terrain("2222222222222222");
    expect(walkFor(t, 2.5, 1, 1)).toBeCloseTo(6.5, 6);
  });

  test("a step of 2 is a wall: the middle stops 0.4 before it", () => {
    const t = terrain("3333333333333333");
    expect(walkFor(t, 2.5, 1, 2)).toBeCloseTo(3.6, 6);
  });

  test("a wall on the left stops the middle 0.4 after it", () => {
    const t = terrain("1111111111111111", 5);
    // left ledge at 5, wave at 1: walking left from the wave into tile 3 is a step up of 4.
    expect(walkFor(t, 6.5, -1, 2)).toBeCloseTo(4.4, 6);
  });

  test("two steps of 1 in a row can be climbed", () => {
    const t = terrain("2300000000000000", 1);
    // tile 3 level 1, tile 4 level 2, tile 5 level 3
    const x = walkFor(t, 2.5, 1, 0.5);
    expect(x).toBeCloseTo(4.5, 6);
    expect(isOverHole(t, x)).toBe(false);
  });

  test("a step of 3 is a wall", () => {
    const t = terrain("4111111111111111");
    expect(walkFor(t, 2.5, 1, 1)).toBeCloseTo(3.6, 6);
  });

  test("drops safely off any height", () => {
    const t = terrain("8111111111111111", 8);
    const x = walkFor(t, 1.5, 1, 1);
    expect(x).toBeCloseTo(5.5, 6);
    expect(isOverHole(t, x)).toBe(false);
  });

  test("walls work the same between the wave and the ledges", () => {
    const t = terrain("1111111111111111", 1, 4);
    // right ledge at level 4 is 3 above column 16
    expect(walkFor(t, 17.5, 1, 2)).toBeCloseTo(19.6, 6);
  });
});

describe("holes", () => {
  test("the middle over a level 0 column is over a hole", () => {
    const t = terrain("1111110000111111");
    expect(isOverHole(t, 9.99)).toBe(false);
    expect(isOverHole(t, 10.0)).toBe(true);
    expect(isOverHole(t, 13.99)).toBe(true);
    expect(isOverHole(t, 14.0)).toBe(false);
  });

  test("walking into a hole ends over it, and stays there", () => {
    const t = terrain("1111110000111111");
    const x = walkFor(t, 8.5, 1, 1);
    expect(isOverHole(t, x)).toBe(true);
    // Once over the hole walking does not carry on to the other side.
    expect(walkFor(t, x, 1, 2)).toBe(x);
  });
});

describe("room bounds", () => {
  test("x stays between 0.4 and 23.6", () => {
    const t = terrain(FLAT);
    expect(walkFor(t, 2, -1, 2)).toBeCloseTo(0.4, 6);
    expect(walkFor(t, 20, 1, 2)).toBeCloseTo(23.6, 6);
  });

  test("a huge step still stays inside and respects walls", () => {
    const t = terrain("1111111111111111", 1, 5);
    expect(walk(t, 10.5, 1, 100)).toBeCloseTo(19.6, 6);
    expect(walk(t, 10.5, -1, 100)).toBeCloseTo(0.4, 6);
  });
});

describe("settle: columns changing under the hacker", () => {
  test("riding: the column they stand on rises and they rise with it", () => {
    const t = terrain("1111111111111111");
    expect(settle(t, 8.5)).toBe(8.5);
    const lifted = terrain("1111555511111111");
    expect(settle(lifted, 8.5)).toBe(8.5);
    expect(isOverHole(lifted, 8.5)).toBe(false);
  });

  test("a wall rising on the right nudges them to 0.4 from it", () => {
    const t = terrain("1111113111111111"); // column 7 is tile 10, level 3
    expect(settle(t, 9.9)).toBeCloseTo(9.6, 6);
    expect(settle(t, 9.5)).toBeCloseTo(9.5, 6);
  });

  test("a wall rising on the left nudges them to 0.4 from it", () => {
    const t = terrain("1111113111111111"); // tile 10 is a wall, stand on tile 11
    expect(settle(t, 11.1)).toBeCloseTo(11.4, 6);
    expect(settle(t, 11.6)).toBeCloseTo(11.6, 6);
  });

  test("a rise of 1 is no wall", () => {
    const t = terrain("1111112111111111");
    expect(settle(t, 9.9)).toBe(9.9);
  });

  test("walls on both sides leave room for the 0.8 wide hacker", () => {
    // tiles 9 and 11 are walls next to tile 10
    const t = terrain("1111131311111111");
    expect(settle(t, 10.5)).toBeCloseTo(10.5, 6);
    expect(settle(t, 10.1)).toBeCloseTo(10.4, 6);
    expect(settle(t, 10.9)).toBeCloseTo(10.6, 6);
  });

  test("a hacker pushed out of the room by a wall is clamped to the bounds", () => {
    expect(settle(terrain(FLAT), 30)).toBeCloseTo(23.6, 6);
    expect(settle(terrain(FLAT), -3)).toBeCloseTo(0.4, 6);
  });
});
