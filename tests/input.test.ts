import { afterEach, describe, expect, it, vi } from "vitest";
import { setupWalkInput } from "../src/input";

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

describe("walk input keys", () => {
  function setup() {
    const win = fakeTarget();
    const doc = { ...fakeTarget(), hidden: false };
    vi.stubGlobal("window", win);
    vi.stubGlobal("document", doc);
    const input = setupWalkInput(
      fakeButton() as unknown as HTMLElement,
      fakeButton() as unknown as HTMLElement,
    );
    return { win, doc, input };
  }

  it("walks while a key is held and stops when it is released", () => {
    const { win, input } = setup();
    win.fire("keydown", { code: "ArrowRight" });
    expect(input.dir()).toBe(1);
    win.fire("keyup", { code: "ArrowRight" });
    expect(input.dir()).toBe(0);
  });

  it("does not restart on key auto-repeat after a stop", () => {
    const { win, input } = setup();
    win.fire("keydown", { code: "ArrowRight" });
    input.release();
    win.fire("keydown", { code: "ArrowRight", repeat: true });
    expect(input.dir()).toBe(0);
    win.fire("keyup", { code: "ArrowRight" });
    win.fire("keydown", { code: "ArrowRight" });
    expect(input.dir()).toBe(1);
  });
});
