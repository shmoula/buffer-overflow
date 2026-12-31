import { describe, expect, test } from "vitest";
import { isLit, headPoint, isHeadLit, type Drone } from "../src/light";
import { roomDef } from "../src/room";
import type { Terrain } from "../src/room";
import { STEP, startRoom, stepWorld, type WorldState } from "../src/world";

const flat = (ledge = 1, level = 1): Terrain => ({ wave: Array<number>(16).fill(level), leftLedge: ledge, rightLedge: ledge });
const withLevel = (tile: number, level: number): Terrain => {
  const wave = Array<number>(16).fill(1);
  wave[tile - 4] = level;
  return { wave, leftLedge: 1, rightLedge: 1 };
};
const LEFT_DRONE: Drone = { x: 18, facing: -1 };
const RIGHT_DRONE: Drone = { x: 6, facing: 1 };
// On level 1 ground the head is at 2.5, so down = 7.5: lit from 3 to 9 tiles ahead.

describe("the head point", () => {
  test("is the middle x, 1.5 above the ground the hacker stands on", () => {
    expect(headPoint(flat(), 10.3)).toEqual({ x: 10.3, y: 2.5 });
    expect(headPoint(withLevel(10, 4), 10.3)).toEqual({ x: 10.3, y: 5.5 });
  });
});

describe("the cone", () => {
  test("lit at both ratio edges, 3 and 9 tiles ahead on level 1 ground", () => {
    expect(isHeadLit(flat(), LEFT_DRONE, 15)).toBe(true); // ratio 0.4
    expect(isHeadLit(flat(), LEFT_DRONE, 9)).toBe(true); // ratio 1.2
    expect(isHeadLit(flat(), LEFT_DRONE, 12)).toBe(true);
  });

  test("dark just outside both ratio edges", () => {
    expect(isHeadLit(flat(), LEFT_DRONE, 15.01)).toBe(false);
    expect(isHeadLit(flat(), LEFT_DRONE, 8.99)).toBe(false);
  });

  test("facing right is the mirror image", () => {
    expect(isHeadLit(flat(), RIGHT_DRONE, 9)).toBe(true);
    expect(isHeadLit(flat(), RIGHT_DRONE, 15)).toBe(true);
    expect(isHeadLit(flat(), RIGHT_DRONE, 8.99)).toBe(false);
    expect(isHeadLit(flat(), RIGHT_DRONE, 15.01)).toBe(false);
  });

  test("higher ground moves the cone nearer: the head is higher, so down is smaller", () => {
    // Level 5 ground: head 6.5, down 3.5, lit from 1.4 to 4.2 tiles ahead.
    const t = withLevel(16, 5);
    expect(isHeadLit(t, LEFT_DRONE, 16.5)).toBe(true); // across 1.5, ratio 0.43
    expect(isHeadLit(t, LEFT_DRONE, 17.5)).toBe(false); // across 0.5
  });

  test("behind and directly below the drone is dark", () => {
    expect(isHeadLit(flat(), LEFT_DRONE, 20.5)).toBe(false);
    expect(isHeadLit(flat(), LEFT_DRONE, 18)).toBe(false);
    expect(isHeadLit(flat(), RIGHT_DRONE, 3.5)).toBe(false);
    expect(isHeadLit(flat(), RIGHT_DRONE, 6)).toBe(false);
  });

  test("a point at or above the drone's level is dark", () => {
    expect(isLit(flat(), LEFT_DRONE, { x: 12, y: 10 })).toBe(false);
    expect(isLit(flat(), LEFT_DRONE, { x: 12, y: 11 })).toBe(false);
  });
});

describe("shadows", () => {
  // Drone at 18 facing left, hacker at 12.5 on level 1: head 2.5. At tile 14's near edge x = 14
  // the line from (18, 10) to (12.5, 2.5) is at about 4.55.
  test("a column that rises above the line casts a shadow", () => {
    expect(isHeadLit(withLevel(14, 4), LEFT_DRONE, 12.5)).toBe(true);
    expect(isHeadLit(withLevel(14, 5), LEFT_DRONE, 12.5)).toBe(false);
    expect(isHeadLit(withLevel(14, 7), LEFT_DRONE, 12.5)).toBe(false);
  });

  test("the edge nearest the hacker is the one that counts", () => {
    // Tile 15's near edge is x = 15, where the line is at about 5.9. At its far edge, x = 16, it
    // would be 7.3, so level 7 only casts a shadow if the near edge is used.
    expect(isHeadLit(withLevel(15, 5), LEFT_DRONE, 12.5)).toBe(true);
    expect(isHeadLit(withLevel(15, 6), LEFT_DRONE, 12.5)).toBe(false);
    expect(isHeadLit(withLevel(15, 7), LEFT_DRONE, 12.5)).toBe(false);
  });

  test("ground that is not between the drone and the hacker casts no shadow", () => {
    expect(isHeadLit(withLevel(11, 8), LEFT_DRONE, 12.5)).toBe(true); // behind the hacker
    expect(isHeadLit(withLevel(19, 8), LEFT_DRONE, 12.5)).toBe(true); // behind the drone
  });

  test("a ledge counts as ground", () => {
    const drone: Drone = { x: 23.5, facing: -1 };
    expect(isHeadLit(flat(6), drone, 16.5)).toBe(true);
    expect(isHeadLit(flat(8), drone, 16.5)).toBe(false);
  });

  test("a ledge in the way on the left, facing right", () => {
    const drone: Drone = { x: 0.5, facing: 1 };
    expect(isHeadLit(flat(8), drone, 7.5)).toBe(false);
    expect(isHeadLit(flat(1), drone, 7.5)).toBe(true);
  });

  test("the hacker's own tile is skipped", () => {
    // A point inside the ground of the hacker's own tile is not shadowed by that tile.
    expect(isLit(withLevel(12, 5), LEFT_DRONE, { x: 12.5, y: 3 })).toBe(true);
    // The same point with that ground one tile nearer the drone is in its shadow.
    expect(isLit(withLevel(13, 5), LEFT_DRONE, { x: 12.5, y: 3 })).toBe(false);
  });
});

/** Room 5: sentry at x = 18 facing left. */
function at(x: number, extra: Partial<WorldState> = {}): WorldState {
  return { ...startRoom(5), x, ...extra };
}
function steps(state: WorldState, n: number, dir: -1 | 0 | 1 = 0): WorldState {
  let s = state;
  for (let i = 0; i < n; i++) s = stepWorld(s, { dir });
  return s;
}

describe("drones in the rooms", () => {
  test("hover at their post, facing the way the room says", () => {
    expect(startRoom(5).drone).toMatchObject({ x: 18, facing: -1 });
    expect(startRoom(3).drone).toMatchObject({ x: 14, facing: -1 });
    expect(startRoom(6).drone).toMatchObject({ x: 15, facing: -1 });
    expect(startRoom(1).drone).toBeNull();
    expect(roomDef(5).drone?.kind).toBe("sentry");
  });
});

describe("the seen timer", () => {
  test("being lit starts the timer at once", () => {
    const s = steps(at(12.5), 1);
    expect(s.litTicks).toBe(1);
    expect(s.status).toBe("playing");
  });

  test("seen after 0.4 s lit, not a step sooner", () => {
    expect(steps(at(12.5), 23).status).toBe("playing");
    expect(steps(at(12.5), 24).status).toBe("seen");
    expect(24 * STEP).toBeCloseTo(0.4, 9);
  });

  test("leaving the light resets the timer to 0", () => {
    const lit = steps(at(12.5), 20);
    expect(lit.litTicks).toBe(20);
    const out = steps({ ...lit, x: 15.5 }, 1);
    expect(out.litTicks).toBe(0);
    // And it starts counting again from 0.
    expect(steps({ ...out, x: 12.5 }, 23).status).toBe("playing");
  });

  test("a frozen world does not count", () => {
    const s = steps(at(12.5), 10);
    expect(stepWorld({ ...s, frozen: true }, { dir: 0 }).litTicks).toBe(10);
  });

  test("shade keeps the hacker safe", () => {
    const shaded = at(12.5, { wave: startRoom(5).wave.map((l, i) => (i + 4 === 14 ? 7 : l)) });
    expect(steps(shaded, 120).status).toBe("playing");
  });

  test("a room without a drone is never lit", () => {
    expect(steps(startRoom(1), 120).litTicks).toBe(0);
  });

  test("walking right without drawing ends in seen, and the room restarts after 1.2 s", () => {
    let s = startRoom(5);
    for (let i = 0; i < 600 && s.status === "playing"; i++) s = stepWorld(s, { dir: 1 });
    expect(s.status).toBe("seen");
    const frozenAt = s.x;
    // The room stays as it was for 1.2 s.
    s = steps(s, 71, 1);
    expect(s.status).toBe("seen");
    expect(s.x).toBe(frozenAt);
    s = steps(s, 1, 1);
    expect(s).toMatchObject({ status: "playing", x: 1.5, noise: 0, ticks: 0, litTicks: 0 });
  });
});
