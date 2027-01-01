import { describe, expect, test } from "vitest";
import { attemptEnded, countFailedTry, hintFor, noTries, restartCounts } from "../src/hints";
import { layoutFor } from "../src/layout";
import { roomDef } from "../src/room";
import { TUNING } from "../src/tuning";

const ROOM_3 = ["IT HEARS YOU. USE THAT.", "NOISE LURES IT.", "IT TURNS TO NOISE. RUN."];

function tried(room: number, times: number): readonly number[] {
  let tries = noTries();
  for (let i = 0; i < times; i++) tries = countFailedTry(tries, room);
  return tries;
}

describe("hintFor", () => {
  test("the steps are at 3 and 6 failed tries", () => {
    expect(TUNING.hintSteps).toEqual([3, 6]);
    const shown = [0, 2, 3, 5, 6, 40].map((n) => hintFor(tried(3, n), 3));
    expect(shown).toEqual([ROOM_3[0], ROOM_3[0], ROOM_3[1], ROOM_3[1], ROOM_3[2], ROOM_3[2]]);
  });

  test("room 1 never changes", () => {
    for (const n of [0, 3, 6, 50]) expect(hintFor(tried(1, n), 1)).toBe("DRAW TO FILL THE HOLE");
  });

  test("rooms 2 to 6 have the table's three hints", () => {
    const all = [
      ["STEPS OF 1 ONLY", "BUILD STAIRS TO CLIMB", "OR RIDE A RISING BLOCK"],
      ROOM_3,
      ["16 HOLES. 10 INK.", "LOWER GROUND = INK BACK", "LET GO OF OLD GROUND"],
      ["IT'S DEAF. MAKE SHADE.", "TALL BLOCKS STOP LIGHT", "MOVE, THEN SHADE AGAIN"],
      ["GRAB DATA. GET BACK.", "LURE IT, THEN FILL", "LURE IT AGAIN TO LEAVE"],
    ];
    all.forEach((hints, i) => {
      const room = i + 2;
      expect([0, 3, 6].map((n) => hintFor(tried(room, n), room))).toEqual(hints);
    });
  });
});

describe("fit", () => {
  test("every hint fits on one line at 1280×800, 390×844 and 360×640", () => {
    // Press Start 2P is square: one character is as wide as the font is tall. The hint line has 4 px padding each side.
    for (const [w, h] of [[1280, 800], [390, 844], [360, 640]] as const) {
      const l = layoutFor(w, h);
      for (let room = 1; room <= 6; room++) {
        for (const hint of roomDef(room).hints) {
          expect(hint.length * l.font).toBeLessThanOrEqual(Math.min(l.roomWidth, w) - 8);
        }
      }
    }
  });
});

describe("counting", () => {
  test("rooms are counted apart", () => {
    const tries = countFailedTry(tried(3, 3), 4);
    expect(hintFor(tries, 3)).toBe(ROOM_3[1]);
    expect(hintFor(tries, 4)).toBe("16 HOLES. 10 INK.");
    expect(hintFor(tries, 2)).toBe("STEPS OF 1 ONLY");
  });

  test("counting does not change the old tries", () => {
    const before = noTries();
    countFailedTry(before, 3);
    expect(before).toEqual(noTries());
  });

  test("Fell and Seen end an attempt once, clearing does not", () => {
    expect(attemptEnded("playing", "fell")).toBe(true);
    expect(attemptEnded("playing", "seen")).toBe(true);
    expect(attemptEnded("fell", "fell")).toBe(false);
    expect(attemptEnded("fell", "playing")).toBe(false);
    expect(attemptEnded("playing", "playing")).toBe(false);
    expect(attemptEnded("playing", "cleared")).toBe(false);
  });

  test("a restart counts only during an attempt, so R on the failure screen adds nothing", () => {
    expect(restartCounts("playing")).toBe(true);
    expect(restartCounts("fell")).toBe(false);
    expect(restartCounts("seen")).toBe(false);
    expect(restartCounts("cleared")).toBe(false);
  });
});
