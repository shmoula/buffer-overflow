import { describe, expect, test } from "vitest";
import { commitDrawing } from "../src/commit";
import { dragEditor, pressEditor } from "../src/editor";
import { isSideways, pauseGame, pauseOnLeave, restartRoom, resumeGame } from "../src/pause";
import { FAIL_SECONDS, advance, startRoom, stepWorld, type WorldState } from "../src/world";

const RIGHT = { dir: 1 } as const;
const IDLE = { dir: 0 } as const;

function walked(): WorldState {
  return advance(startRoom(1), 0.5, RIGHT);
}

function drawing(): WorldState {
  return dragEditor(pressEditor(walked(), 7, 1), 8, 1);
}

function fell(): WorldState {
  let s = startRoom(1);
  for (let i = 0; i < 600 && s.status === "playing"; i++) s = stepWorld(s, RIGHT);
  return s;
}

describe("pausing", () => {
  test("pause freezes the world, resume continues from the same spot", () => {
    const before = walked();
    const paused = pauseGame(before);
    expect(paused.paused).toBe(true);
    const later = advance(paused, 2, RIGHT);
    expect(later.x).toBe(before.x);
    expect(later.ticks).toBe(before.ticks);
    const resumed = resumeGame(later);
    expect(resumed.paused).toBe(false);
    expect(advance(resumed, 0.5, RIGHT).x).toBeGreaterThan(before.x);
  });

  test("the editor ignores presses while paused", () => {
    const paused = pauseGame(walked());
    expect(pressEditor(paused, 7, 1)).toBe(paused);
  });

  test("pausing while drawing keeps the drawing, and resume is still frozen", () => {
    const d = drawing();
    const paused = pauseGame(d);
    expect(paused.drawing).toEqual(d.drawing);
    const resumed = resumeGame(paused);
    expect(resumed.drawing).toEqual(d.drawing);
    expect(resumed.frozen).toBe(true);
    expect(advance(resumed, 1, RIGHT).x).toBe(d.x);
  });

  test("a drag still going when the game pauses does not change the drawing", () => {
    const paused = pauseGame(drawing());
    expect(dragEditor(paused, 12, 5)).toBe(paused);
  });

  test("a paused drawing cannot be committed", () => {
    const paused = pauseGame(drawing());
    expect(commitDrawing(paused)).toBe(paused);
  });

  test("P does nothing while the failure screen shows or after clearing", () => {
    const f = fell();
    expect(f.status).toBe("fell");
    expect(pauseGame(f)).toBe(f);
    const cleared: WorldState = { ...startRoom(1), status: "cleared" };
    expect(pauseGame(cleared)).toBe(cleared);
  });
});

describe("losing focus", () => {
  test("pauses a room being played, and nothing resumes it", () => {
    const s = pauseOnLeave(walked());
    expect(s.paused).toBe(true);
    expect(advance(s, 5, IDLE).paused).toBe(true);
  });

  test("keeps a drawing", () => {
    expect(pauseOnLeave(drawing()).drawing).not.toBeNull();
  });

  test("during the failure screen it opens PAUSED once the room has restarted", () => {
    let s = pauseOnLeave(fell());
    expect(s.paused).toBe(false);
    expect(s.status).toBe("fell");
    s = advance(s, FAIL_SECONDS + 0.1, IDLE);
    expect(s.status).toBe("playing");
    expect(s.x).toBe(1.5);
    expect(s.paused).toBe(true);
  });

  test("does nothing after the room is cleared", () => {
    const cleared: WorldState = { ...startRoom(1), status: "cleared" };
    expect(pauseOnLeave(cleared)).toBe(cleared);
  });
});

describe("restart", () => {
  test("puts back wave, hacker, noise, lock, clock and drawing", () => {
    let s = pressEditor(startRoom(1), 7, 1);
    for (const c of [8, 9, 10]) s = dragEditor(s, c, 1);
    s = commitDrawing(s);
    s = advance(s, 0.3, RIGHT);
    expect(s.noise).toBe(4);
    expect(restartRoom(s)).toEqual(startRoom(1));
  });

  test("works from paused and from a drawing", () => {
    expect(restartRoom(pauseGame(drawing()))).toEqual(startRoom(1));
  });

  test("keeps the same room", () => {
    expect(restartRoom(startRoom(3)).roomNumber).toBe(3);
  });

  test("does nothing once the room is cleared", () => {
    const cleared: WorldState = { ...startRoom(1), status: "cleared" };
    expect(restartRoom(cleared)).toBe(cleared);
  });
});

describe("isSideways", () => {
  test("a touch screen in landscape under 500 px tall", () => {
    expect(isSideways({ width: 844, height: 390, touch: true })).toBe(true);
  });
  test("portrait is not sideways", () => {
    expect(isSideways({ width: 390, height: 844, touch: true })).toBe(false);
  });
  test("a computer window is never sideways", () => {
    expect(isSideways({ width: 1280, height: 400, touch: false })).toBe(false);
  });
  test("a tall landscape touch screen is fine", () => {
    expect(isSideways({ width: 1280, height: 800, touch: true })).toBe(false);
    expect(isSideways({ width: 900, height: 500, touch: true })).toBe(false);
  });
});
