import { describe, expect, test } from "vitest";
import {
  GOLD_TOTAL,
  formatTime,
  freshProgress,
  medalFor,
  nextTarget,
  playTarget,
  recordClear,
  totalScore,
  unlockUpTo,
} from "../src/progress";

describe("medalFor", () => {
  test("gold at or under the gold target", () => {
    expect(medalFor(1, 4)).toBe("gold");
    expect(medalFor(1, 3)).toBe("gold");
  });
  test("silver at or under the silver target", () => {
    expect(medalFor(1, 5)).toBe("silver");
    expect(medalFor(1, 8)).toBe("silver");
  });
  test("bronze above the silver target", () => {
    expect(medalFor(1, 9)).toBe("bronze");
  });
  test("uses each room's own targets", () => {
    expect(medalFor(3, 1)).toBe("gold");
    expect(medalFor(3, 4)).toBe("silver");
    expect(medalFor(3, 5)).toBe("bronze");
    expect(medalFor(4, 28)).toBe("silver");
  });
});

describe("recordClear", () => {
  test("starts with only room 1 unlocked and no bests", () => {
    const p = freshProgress();
    expect(p.unlocked).toBe(1);
    expect(p.best).toEqual([null, null, null, null, null, null]);
    expect(p.mute).toBe(false);
  });
  test("keeps the lowest noise as best", () => {
    let p = recordClear(freshProgress(), 1, 10);
    expect(p.best[0]).toBe(10);
    p = recordClear(p, 1, 12);
    expect(p.best[0]).toBe(10);
    p = recordClear(p, 1, 4);
    expect(p.best[0]).toBe(4);
  });
  test("unlocks the next room, never locking again", () => {
    let p = recordClear(freshProgress(), 1, 10);
    expect(p.unlocked).toBe(2);
    p = recordClear(p, 2, 10);
    expect(p.unlocked).toBe(3);
    p = recordClear(p, 1, 4);
    expect(p.unlocked).toBe(3);
  });
  test("clearing room 6 unlocks nothing more", () => {
    const p = recordClear(unlockUpTo(freshProgress(), 6), 6, 6);
    expect(p.unlocked).toBe(6);
  });
  test("does not change the old state", () => {
    const p = freshProgress();
    recordClear(p, 1, 4);
    expect(p.best[0]).toBeNull();
    expect(p.unlocked).toBe(1);
  });
});

describe("unlockUpTo", () => {
  test("unlocks rooms 1 to N", () => {
    expect(unlockUpTo(freshProgress(), 4).unlocked).toBe(4);
  });
  test("never locks a room again", () => {
    const p = unlockUpTo(freshProgress(), 5);
    expect(unlockUpTo(p, 2).unlocked).toBe(5);
  });
});

describe("playTarget", () => {
  test("opens room 1 at first", () => {
    expect(playTarget(freshProgress())).toBe(1);
  });
  test("opens the first unlocked room that is not cleared", () => {
    let p = recordClear(freshProgress(), 1, 4);
    expect(playTarget(p)).toBe(2);
    p = unlockUpTo(p, 4);
    p = recordClear(p, 3, 1);
    expect(playTarget(p)).toBe(2);
  });
  test("skips cleared rooms and stops at the first gap", () => {
    const p = { ...freshProgress(), unlocked: 3, best: [4, 4, null, null, null, null] };
    expect(playTarget(p)).toBe(3);
  });
  test("opens the rooms screen when every unlocked room is cleared", () => {
    const some = { ...freshProgress(), unlocked: 2, best: [4, 4, null, null, null, null] };
    expect(playTarget(some)).toBe("rooms");
    const all = { ...freshProgress(), unlocked: 6, best: [1, 1, 1, 1, 1, 1] };
    expect(playTarget(all)).toBe("rooms");
  });
});

describe("nextTarget", () => {
  test("bronze shows the silver target", () => {
    expect(nextTarget(1, 9)).toBe("SILVER 8");
    expect(nextTarget(4, 40)).toBe("SILVER 28");
  });
  test("silver shows the gold target", () => {
    expect(nextTarget(1, 8)).toBe("GOLD 4");
    expect(nextTarget(4, 28)).toBe("GOLD 22");
  });
  test("gold is reached", () => {
    expect(nextTarget(1, 4)).toBe("GOLD REACHED");
  });
});

describe("totalScore", () => {
  test("is null until all six rooms are cleared", () => {
    const p = { ...freshProgress(), best: [4, 4, 1, 22, 11, null] };
    expect(totalScore(p)).toBeNull();
  });
  test("is the sum of all bests", () => {
    const p = { ...freshProgress(), unlocked: 6, best: [10, 10, 1, 22, 11, 6] };
    expect(totalScore(p)).toBe(60);
  });
  test("gold total is 48", () => {
    expect(GOLD_TOTAL).toBe(48);
  });
});

describe("formatTime", () => {
  test("formats world seconds as m:ss", () => {
    expect(formatTime(34)).toBe("0:34");
    expect(formatTime(0)).toBe("0:00");
    expect(formatTime(5)).toBe("0:05");
    expect(formatTime(60)).toBe("1:00");
    expect(formatTime(125)).toBe("2:05");
  });
  test("rounds down", () => {
    expect(formatTime(34.99)).toBe("0:34");
  });
  test("treats bad input as zero", () => {
    expect(formatTime(-3)).toBe("0:00");
    expect(formatTime(Number.NaN)).toBe("0:00");
  });
});
