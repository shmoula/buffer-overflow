import { describe, expect, test } from "vitest";
import { freshProgress, recordClear } from "../src/progress";
import { blinkOn, commitBlinks, handAt, handShown, roomRestarted, tutorialActive } from "../src/tutorial";

describe("tutorial", () => {
  test("shows in room 1 until it has a Best", () => {
    const fresh = freshProgress();
    expect(tutorialActive(fresh, 1)).toBe(true);
    expect(tutorialActive(fresh, 2)).toBe(false);
    expect(tutorialActive(recordClear(fresh, 1, 4), 1)).toBe(false);
  });

  test("the hand stops once a drawing was started and is back after a restart", () => {
    const fresh = freshProgress();
    expect(handShown(fresh, 1, false)).toBe(true);
    expect(handShown(fresh, 1, true)).toBe(false);
  });

  test("a clock that goes back means the room restarted", () => {
    expect(roomRestarted({ ticks: 90, status: "playing" }, { ticks: 0, status: "playing" })).toBe(true);
    expect(roomRestarted({ ticks: 90, status: "playing" }, { ticks: 91, status: "playing" })).toBe(false);
    expect(roomRestarted({ ticks: 0, status: "playing" }, { ticks: 0, status: "playing" })).toBe(false);
  });

  test("a failure that goes back to playing is a restart, even when the clock was already near 0", () => {
    expect(roomRestarted({ ticks: 0, status: "fell" }, { ticks: 0, status: "playing" })).toBe(true);
    expect(roomRestarted({ ticks: 5, status: "seen" }, { ticks: 0, status: "playing" })).toBe(true);
    expect(roomRestarted({ ticks: 5, status: "seen" }, { ticks: 5, status: "seen" })).toBe(false);
  });

  test("COMMIT blinks only while a drawing exists", () => {
    const fresh = freshProgress();
    expect(commitBlinks(fresh, 1, true)).toBe(true);
    expect(commitBlinks(fresh, 1, false)).toBe(false);
    expect(commitBlinks(fresh, 2, true)).toBe(false);
  });

  test("neither shows once room 1 has a Best", () => {
    const done = recordClear(freshProgress(), 1, 4);
    expect(handShown(done, 1, false)).toBe(false);
    expect(commitBlinks(done, 1, true)).toBe(false);
  });

  test("the hand moves over columns 7 to 10 and repeats", () => {
    const columns = new Set<number>();
    for (let t = 0; t < 4; t += 0.05) {
      const { column } = handAt(t);
      expect(column).toBeGreaterThanOrEqual(7);
      expect(column).toBeLessThanOrEqual(10);
      columns.add(column);
    }
    expect([...columns].sort((a, b) => a - b)).toEqual([7, 8, 9, 10]);
    expect(handAt(0.1)).toEqual(handAt(0.1 + 1.8));
  });

  test("the blink alternates", () => {
    expect(blinkOn(0)).toBe(true);
    expect(blinkOn(0.5)).toBe(false);
    expect(blinkOn(0.8)).toBe(true);
  });
});
