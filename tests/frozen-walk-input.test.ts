import { afterEach, describe, expect, it, vi } from "vitest";
import { setupWalkInput, walkDirection } from "../src/input";
import { advance, isStopped, startRoom } from "../src/world";

type Handler = (e: Record<string, unknown>) => void;

function fakeTarget() {
  const handlers = new Map<string, Handler[]>();
  return {
    addEventListener: (type: string, h: Handler) => {
      handlers.set(type, [...(handlers.get(type) ?? []), h]);
    },
    fire: (type: string, e: Record<string, unknown> = {}) => {
      for (const h of handlers.get(type) ?? []) h({ preventDefault: () => {}, ...e });
    },
  };
}

function fakeButton() {
  return {
    ...fakeTarget(),
    classList: { add: () => {}, remove: () => {} },
    hasPointerCapture: () => false,
    releasePointerCapture: () => {},
  };
}

afterEach(() => vi.unstubAllGlobals());

describe("walk input after a freeze", () => {
  function setup() {
    const win = fakeTarget();
    const doc = { ...fakeTarget(), hidden: false };
    vi.stubGlobal("window", win);
    vi.stubGlobal("document", doc);
    const right = fakeButton();
    const input = setupWalkInput(fakeButton() as unknown as HTMLElement, right as unknown as HTMLElement);
    return { win, right, input };
  }

  it("does not walk while the world is frozen", () => {
    const { win, input } = setup();
    win.fire("keydown", { code: "ArrowRight" });
    expect(walkDirection(input, true)).toBe(0);
  });

  it("a key held through a freeze does not walk when time restarts", () => {
    const { win, input } = setup();
    win.fire("keydown", { code: "ArrowRight" });
    walkDirection(input, true);
    expect(walkDirection(input, false)).toBe(0);
    win.fire("keydown", { code: "ArrowRight", repeat: true });
    expect(walkDirection(input, false)).toBe(0);
  });

  it("a button held through a freeze does not walk when time restarts", () => {
    const { right, input } = setup();
    right.fire("pointerdown", { pointerId: 1, pointerType: "mouse" });
    expect(walkDirection(input, false)).toBe(1);
    walkDirection(input, true);
    expect(walkDirection(input, false)).toBe(0);
  });

  it("walks again after a fresh press", () => {
    const { win, input } = setup();
    walkDirection(input, true);
    win.fire("keydown", { code: "ArrowLeft" });
    expect(walkDirection(input, false)).toBe(-1);
  });

  it("a key held through a fall does not walk after the room restarts, until pressed again", () => {
    const { win, input } = setup();
    const start = startRoom(1);
    let state = start;
    const frame = () => {
      state = advance(state, 1 / 60, { dir: walkDirection(input, isStopped(state)) });
    };

    win.fire("keydown", { code: "ArrowRight" });
    for (let i = 0; i < 1200 && state.status === "playing"; i++) frame();
    expect(state.status).toBe("fell");
    for (let i = 0; i < 120 && state.status === "fell"; i++) frame();
    expect(state.status).toBe("playing");

    for (let i = 0; i < 30; i++) frame();
    expect(state.x).toBe(start.x);

    win.fire("keydown", { code: "ArrowRight" });
    for (let i = 0; i < 30; i++) frame();
    expect(state.x).toBeGreaterThan(start.x);
  });

  it.each(["fell", "seen", "cleared"] as const)("the hacker is stopped while the room is %s", (status) => {
    expect(isStopped({ ...startRoom(1), status })).toBe(true);
  });

  it("the hacker is stopped while drawing or paused, and not while playing", () => {
    expect(isStopped({ ...startRoom(1), frozen: true })).toBe(true);
    expect(isStopped({ ...startRoom(1), paused: true })).toBe(true);
    expect(isStopped(startRoom(1))).toBe(false);
  });
});
