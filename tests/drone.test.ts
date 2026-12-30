import { describe, expect, test } from "vitest";
import { hearCommit, hearsCommit, startDrone, stepDrone, type DroneState } from "../src/drone";
import { pressEditor } from "../src/editor";
import { startRoom, stepWorld, type WorldState } from "../src/world";
import { setColumnsAndCommit, waitForLock } from "./helpers/play";

const DT = 1 / 60;
const listener = () => startDrone({ kind: "listener", x: 14, facing: -1 });
const sentry = () => startDrone({ kind: "sentry", x: 18, facing: -1 });

function run(drone: DroneState, seconds: number): DroneState {
  let d = drone;
  const steps = Math.round(seconds / DT);
  for (let i = 0; i < steps; i++) d = stepDrone(d, DT);
  return d;
}

describe("hearing", () => {
  test("hears within the reach, in either direction", () => {
    expect(hearsCommit(listener(), 12.5, 1.5)).toBe(true);
    expect(hearsCommit(listener(), 15.5, 1.5)).toBe(true);
    expect(hearsCommit(listener(), 10, 1.5)).toBe(false);
  });

  test("distance exactly at the reach is heard, a little more is not", () => {
    expect(hearsCommit(listener(), 12.5, 1.5)).toBe(true);
    expect(hearsCommit(listener(), 12.4, 1.5)).toBe(false);
  });

  test("a sentry never hears and never reacts", () => {
    const s = sentry();
    expect(hearsCommit(s, 18, 100)).toBe(false);
    expect(hearCommit(s, 18, 100)).toBe(s);
    expect(run(s, 5)).toEqual(s);
  });
});

describe("listener states", () => {
  test("hover: stays at its post facing its set direction", () => {
    const d = run(listener(), 3);
    expect(d).toMatchObject({ mode: "hover", x: 14, facing: -1 });
  });

  test("heard: stops, keeps its facing, for 0.5 s", () => {
    const d = hearCommit(listener(), 17.5, 4)!;
    expect(d).toMatchObject({ mode: "heard", x: 14, facing: -1 });
    expect(run(d, 0.45)).toMatchObject({ mode: "heard", x: 14, facing: -1 });
    expect(run(d, 0.5).mode).toBe("fly");
  });

  test("fly: moves to the source at 2 tiles/s facing the way it moves", () => {
    const flying = run(hearCommit(listener(), 17.5, 4)!, 0.5);
    expect(flying).toMatchObject({ mode: "fly", facing: -1, x: 14 });
    const d = run(flying, 1);
    expect(d.mode).toBe("fly");
    expect(d.x).toBeCloseTo(16, 5);
    expect(d.facing).toBe(1);
  });

  test("flying left faces left", () => {
    const d = run(hearCommit(startDrone({ kind: "listener", x: 14, facing: 1 }), 10, 8)!, 1);
    expect(d.facing).toBe(-1);
    expect(d.x).toBeLessThan(14);
  });

  test("look: on arrival stays for 2 s, keeping its facing", () => {
    // 3.5 tiles: 1.75 s of flight.
    const arrived = run(hearCommit(listener(), 17.5, 4)!, 0.5 + 1.75);
    expect(arrived).toMatchObject({ mode: "look", x: 17.5, facing: 1 });
    expect(run(arrived, 1.95)).toMatchObject({ mode: "look", x: 17.5, facing: 1 });
    expect(run(arrived, 2).mode).toBe("return");
  });

  test("return: flies back at the same speed facing the way it moves, then turns and hovers", () => {
    const start = run(hearCommit(listener(), 17.5, 4)!, 0.5 + 1.75 + 2);
    expect(start.mode).toBe("return");
    const back = run(start, 1);
    expect(back.mode).toBe("return");
    expect(back.x).toBeCloseTo(15.5, 5);
    expect(back.facing).toBe(-1);
    const home = run(start, 1.75);
    expect(home).toMatchObject({ mode: "hover", x: 14, facing: -1 });
  });

  test("at its post it turns to its set direction", () => {
    const post = { kind: "listener", x: 14, facing: 1 } as const;
    const start = run(hearCommit(startDrone(post), 10.5, 8)!, 0.5 + 1.75 + 2);
    expect(start.facing).toBe(-1);
    expect(run(start, 1.75)).toMatchObject({ mode: "hover", x: 14, facing: 1 });
  });

  test("a commit heard at the post's own x flies nowhere and keeps facing", () => {
    const d = run(hearCommit(listener(), 14, 1)!, 0.5 + 0.1);
    expect(d).toMatchObject({ mode: "look", x: 14, facing: -1 });
  });
});

describe("in the world", () => {
  test("a drone stays put while a drawing exists", () => {
    let s = setColumnsAndCommit(startRoom(3), [[11, 2]]);
    s = pressEditor(waitForLock(s), 3, 3);
    expect(s.frozen).toBe(true);
    const before = s.drone;
    for (let i = 0; i < 120; i++) s = stepWorld(s, { dir: 0 });
    expect(s.drone).toEqual(before);
  });

  test("walls don't block sound: a tall wall between source and listener changes nothing", () => {
    const s = setColumnsAndCommit(startRoom(3), [[13, 8], [11, 2]]);
    expect(s.drone?.mode).toBe("heard");
  });

  test("the light can catch the hacker in every listener state", () => {
    // A drone at x = 14 facing left lights x 5 to 11 on level 1 ground, so the hacker at 8.5 is lit.
    // Fly has a far target and Return a post away from the drone, so neither mode ends during the check.
    for (const mode of ["heard", "fly", "look", "return"] as const) {
      const base = startRoom(3);
      const drone = {
        ...base.drone!,
        mode,
        x: 14,
        facing: -1 as const,
        target: 5,
        post: { x: 10, facing: -1 as const },
      };
      let t: WorldState = { ...base, x: 8.5, drone };
      for (let i = 0; i < 24 && t.status === "playing"; i++) t = stepWorld(t, { dir: 0 });
      expect(t.status, mode).toBe("seen");
      expect(t.drone?.mode, mode).toBe(mode);
    }
  });
});

describe("a second commit while busy", () => {
  const heard = (d: DroneState, source: number) => hearCommit(d, source, 20)!;

  test("during heard restarts heard with the new source", () => {
    const d = heard(run(heard(listener(), 17.5), 0.3), 10.5);
    expect(d).toMatchObject({ mode: "heard", x: 14, facing: -1 });
    const flying = run(d, 0.5 + 0.5);
    expect(flying.x).toBeCloseTo(13, 5);
  });

  test("during fly restarts heard where it is, keeping its facing", () => {
    const flying = run(heard(listener(), 17.5), 1);
    const d = heard(flying, 5.5);
    expect(d).toMatchObject({ mode: "heard", facing: 1 });
    expect(d.x).toBeCloseTo(flying.x, 9);
    expect(run(d, 0.5).mode).toBe("fly");
    expect(run(d, 1.5).facing).toBe(-1);
  });

  test("during look restarts heard, timer reset", () => {
    const looking = run(heard(listener(), 17.5), 0.5 + 1.75 + 1);
    expect(looking.mode).toBe("look");
    expect(heard(looking, 17.5).mode).toBe("heard");
  });

  test("during return restarts heard", () => {
    const returning = run(heard(listener(), 17.5), 0.5 + 1.75 + 2 + 0.5);
    expect(returning.mode).toBe("return");
    expect(heard(returning, 17.5).mode).toBe("heard");
  });
});
