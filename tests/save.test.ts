import { describe, expect, test } from "vitest";
import { freshProgress, recordClear } from "../src/progress";
import { SAVE_KEY, loadProgress, saveProgress, type SaveStorage } from "../src/save";

function memoryStorage(): SaveStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
  };
}

const blocked: SaveStorage = {
  getItem: () => {
    throw new Error("blocked");
  },
  setItem: () => {
    throw new Error("blocked");
  },
};

const NONE = [null, null, null, null, null, null];

describe("save", () => {
  test("round trip keeps best, unlocked rooms and mute", () => {
    const storage = memoryStorage();
    const progress = { ...recordClear(recordClear(freshProgress(), 1, 4), 2, 10), mute: true };
    saveProgress(storage, progress);
    expect(loadProgress(storage)).toEqual(progress);
  });

  test("empty storage gives a fresh state", () => {
    expect(loadProgress(memoryStorage())).toEqual(freshProgress());
  });

  test("blocked storage gives a fresh state", () => {
    expect(loadProgress(blocked)).toEqual(freshProgress());
  });

  test("a blocked save never throws", () => {
    expect(() => saveProgress(blocked, freshProgress())).not.toThrow();
  });

  test("missing storage gives a fresh state and does not throw", () => {
    expect(loadProgress(null)).toEqual(freshProgress());
    expect(() => saveProgress(null, freshProgress())).not.toThrow();
  });

  test.each([
    ["not json", "{oops"],
    ["null", "null"],
    ["a number", "5"],
    ["an empty object", "{}"],
    ["best not an array", JSON.stringify({ best: 3, unlocked: 1, mute: false })],
    ["best too short", JSON.stringify({ best: [1, 2], unlocked: 1, mute: false })],
    ["best with a string", JSON.stringify({ best: ["a", null, null, null, null, null], unlocked: 1, mute: false })],
    ["best with a negative", JSON.stringify({ best: [-1, null, null, null, null, null], unlocked: 1, mute: false })],
    ["best with a fraction", JSON.stringify({ best: [1.5, null, null, null, null, null], unlocked: 1, mute: false })],
    ["unlocked too big", JSON.stringify({ best: NONE, unlocked: 7, mute: false })],
    ["unlocked zero", JSON.stringify({ best: NONE, unlocked: 0, mute: false })],
    ["unlocked a string", JSON.stringify({ best: NONE, unlocked: "1", mute: false })],
    ["mute not a boolean", JSON.stringify({ best: NONE, unlocked: 1, mute: "yes" })],
    ["a cleared room that is locked", JSON.stringify({ best: [null, 3, null, null, null, null], unlocked: 1, mute: false })],
  ])("broken data (%s) gives a fresh state", (_name, raw) => {
    const storage = memoryStorage();
    storage.data.set(SAVE_KEY, raw);
    expect(loadProgress(storage)).toEqual(freshProgress());
  });
});
