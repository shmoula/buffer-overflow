import { describe, expect, test } from "vitest";
import { ROOMS } from "../src/room";
import {
  FAIL_SECONDS,
  STEP,
  advance,
  clockSeconds,
  doorOpen,
  replaceWave,
  startRoom,
  stepWorld,
  type WorldState,
} from "../src/world";

const RIGHT = { dir: 1 } as const;
const LEFT = { dir: -1 } as const;
const IDLE = { dir: 0 } as const;

/** Advance in 1/60 s steps until `done` or `limit` seconds pass. */
function run(state: WorldState, input: { dir: -1 | 0 | 1 }, done: (s: WorldState) => boolean, limit = 30): WorldState {
  let s = state;
  for (let i = 0; i < limit * 60 && !done(s); i++) s = stepWorld(s, input);
  return s;
}

/** A start state with the hacker somewhere else. */
function at(room: number, x: number, extra: Partial<WorldState> = {}): WorldState {
  return { ...startRoom(room), x, ...extra };
}

describe("starting a room", () => {
  test("hacker on the left ledge at x = 1.5, starting wave, noise and clock at 0", () => {
    const s = startRoom(1);
    expect(s.x).toBe(1.5);
    expect(s.wave).toEqual(ROOMS[0]!.wave);
    expect(s.noise).toBe(0);
    expect(s.lock).toBe(0);
    expect(clockSeconds(s)).toBe(0);
    expect(s.status).toBe("playing");
    expect(s.frozen).toBe(false);
    expect(s.facing).toBe(1);
  });

  test("the door is open, except in room 6 until the data is taken", () => {
    expect(doorOpen(startRoom(1))).toBe(true);
    expect(doorOpen(startRoom(5))).toBe(true);
    expect(doorOpen(startRoom(6))).toBe(false);
    expect(doorOpen({ ...startRoom(6), dataTaken: true })).toBe(true);
  });
});

describe("one step", () => {
  test("frozen means nothing changes", () => {
    const s: WorldState = { ...startRoom(1), frozen: true };
    expect(stepWorld(s, RIGHT)).toEqual(s);
    expect(advance(s, 5, RIGHT)).toEqual(s);
  });

  test("walking moves 4 tiles per second and the clock counts world time", () => {
    const s = run(startRoom(2), RIGHT, (w) => w.ticks >= 30);
    expect(s.x).toBeCloseTo(3.5, 6);
    expect(clockSeconds(s)).toBeCloseTo(0.5, 6);
  });

  test("the clock keeps counting while standing still, but not while frozen", () => {
    let s = run(startRoom(2), IDLE, (w) => w.ticks >= 60);
    expect(clockSeconds(s)).toBeCloseTo(1, 6);
    s = { ...s, frozen: true };
    s = advance(s, 3, IDLE);
    expect(clockSeconds(s)).toBeCloseTo(1, 6);
  });

  test("facing follows the last way walked", () => {
    let s = stepWorld(at(2, 5.5), LEFT);
    expect(s.facing).toBe(-1);
    s = stepWorld(s, IDLE);
    expect(s.facing).toBe(-1);
    expect(s.walking).toBe(false);
    s = stepWorld(s, RIGHT);
    expect(s.facing).toBe(1);
    expect(s.walking).toBe(true);
  });

  test("a rising wall beside the hacker nudges them aside (replaceWave)", () => {
    const s = at(2, 9.9);
    const wave = [...s.wave];
    wave[6] = 4; // column 7 is tile 10
    expect(replaceWave(s, wave).x).toBeCloseTo(9.6, 6);
    expect(replaceWave(s, wave).wave).toEqual(wave);
  });

  test("riding: a column rising under the hacker leaves them where they are", () => {
    const s = at(2, 9.5);
    const wave = [...s.wave];
    wave[5] = 5; // column 6 is tile 9
    expect(replaceWave(s, wave).x).toBe(9.5);
  });
});

describe("frame rate independence", () => {
  const frames = [1 / 60, 1 / 30, 1 / 120, 1 / 144, 1 / 50, 0.1];

  test("the same total time gives the same result", () => {
    const results = frames.map((dt) => {
      let s = startRoom(2);
      const count = Math.round(2 / dt);
      for (let i = 0; i < count; i++) s = advance(s, dt, RIGHT);
      return s;
    });
    // Compare after a whole second of total time: x and clock are identical.
    const [first, ...rest] = results;
    for (const r of rest) {
      expect(r.ticks).toBe(first!.ticks);
      expect(r.x).toBeCloseTo(first!.x, 9);
      expect(r.status).toBe(first!.status);
    }
    expect(first!.ticks).toBe(120);
  });

  test("a frame shorter than a step carries over", () => {
    let s = startRoom(2);
    s = advance(s, STEP / 2, RIGHT);
    expect(s.ticks).toBe(0);
    s = advance(s, STEP / 2, RIGHT);
    expect(s.ticks).toBe(1);
  });
});

describe("falling", () => {
  test("walking into the hole is Fell: the room freezes", () => {
    const s = run(startRoom(1), RIGHT, (w) => w.status !== "playing");
    expect(s.status).toBe("fell");
    expect(s.x).toBeGreaterThanOrEqual(10);
    expect(s.x).toBeLessThan(14);
    // Frozen: walking has no effect.
    const later = stepWorld(s, RIGHT);
    expect(later.x).toBe(s.x);
    expect(later.status).toBe("fell");
  });

  test("after 1.2 s the room restarts: wave, hacker, noise, lock and clock", () => {
    const fell = run(startRoom(1), RIGHT, (w) => w.status !== "playing");
    const dirty: WorldState = { ...fell, noise: 7, lock: 0.5, wave: [...fell.wave].fill(3) };
    expect(FAIL_SECONDS).toBe(1.2);
    // 71 steps later still frozen on screen
    let s = dirty;
    for (let i = 0; i < 71; i++) s = stepWorld(s, IDLE);
    expect(s.status).toBe("fell");
    s = stepWorld(s, IDLE);
    const fresh = startRoom(1);
    expect(s).toEqual(fresh);
  });

  test("holding right through the restart walks again at once", () => {
    const fell = run(startRoom(1), RIGHT, (w) => w.status !== "playing");
    let s = fell;
    for (let i = 0; i < 72; i++) s = stepWorld(s, RIGHT);
    expect(s.status).toBe("playing");
    expect(s.x).toBe(1.5);
  });
});

describe("rooms 1 to 5 clear at the door", () => {
  test("the middle entering tile 22 clears the room and freezes the world", () => {
    const open = { ...startRoom(3), x: 21.9 };
    const cleared = run(open, RIGHT, (w) => w.status !== "playing");
    expect(cleared.status).toBe("cleared");
    expect(cleared.x).toBeGreaterThanOrEqual(22);
    expect(cleared.x).toBeLessThan(22.1);
    const after = stepWorld(cleared, LEFT);
    expect(after).toEqual(cleared);
  });

  test("just short of x = 22 does not clear", () => {
    const s = stepWorld(at(3, 21.5), IDLE);
    expect(s.status).toBe("playing");
  });

  test("the clock stops at clear", () => {
    const cleared = run(at(3, 21.9), RIGHT, (w) => w.status !== "playing");
    const t = clockSeconds(cleared);
    expect(clockSeconds(advance(cleared, 5, IDLE))).toBe(t);
  });
});

describe("room 6: data before door", () => {
  test("starting inside tile 1 does not clear it", () => {
    const s = run(startRoom(6), IDLE, (w) => w.ticks >= 120);
    expect(s.status).toBe("playing");
    const walkedLeft = run(startRoom(6), LEFT, (w) => w.ticks >= 120);
    expect(walkedLeft.status).toBe("playing");
    expect(walkedLeft.x).toBeCloseTo(0.4, 6);
  });

  test("the middle entering tile 22 takes the data and opens the door", () => {
    const s = at(6, 21.9);
    expect(s.dataTaken).toBe(false);
    const taken = run(s, RIGHT, (w) => w.dataTaken);
    expect(taken.dataTaken).toBe(true);
    expect(taken.x).toBeGreaterThanOrEqual(22);
    expect(taken.status).toBe("playing");
    expect(doorOpen(taken)).toBe(true);
  });

  test("the room clears when the middle then moves into tile 1", () => {
    const taken: WorldState = { ...at(6, 3.5), dataTaken: true };
    const almost = run(taken, LEFT, (w) => w.x < 2.05);
    expect(almost.status).toBe("playing");
    const cleared = run(almost, LEFT, (w) => w.status !== "playing");
    expect(cleared.status).toBe("cleared");
    expect(cleared.x).toBeLessThan(2);
  });

  test("starting inside tile 1 with the data taken clears when the middle moves into tile 1 again", () => {
    // Not clearing at the start is about the data: with it taken, being in tile 1 clears.
    const s = stepWorld({ ...startRoom(6), dataTaken: true }, IDLE);
    expect(s.status).toBe("cleared");
  });

  test("walking into the hole is Fell in room 6 too, and the data is put back on restart", () => {
    const withData: WorldState = { ...at(6, 8.5), dataTaken: true };
    const fell = run(withData, RIGHT, (w) => w.status !== "playing");
    expect(fell.status).toBe("fell");
    let s = fell;
    for (let i = 0; i < 72; i++) s = stepWorld(s, IDLE);
    expect(s.dataTaken).toBe(false);
    expect(doorOpen(s)).toBe(false);
  });
});
