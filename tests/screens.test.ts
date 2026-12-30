import { describe, expect, test } from "vitest";
import { freshProgress, recordClear, unlockUpTo } from "../src/progress";
import { openingScreen, playDestination, roomCards, TAGLINE, TITLE_LINES } from "../src/screens";

describe("title wording", () => {
  test("two title lines and three tagline lines", () => {
    expect(TITLE_LINES).toEqual(["BUFFER", "OVERFLOW"]);
    expect(TAGLINE).toEqual(["DRAW SOUND.", "WALK ON IT.", "STAY QUIET."]);
  });
});

describe("roomCards", () => {
  test("fresh game: room 1 is NEW and the other five are LOCKED", () => {
    const cards = roomCards(freshProgress());
    expect(cards.map((c) => `${c.number} ${c.name}`)).toEqual([
      "1 BRIDGE",
      "2 LIFT",
      "3 EARS",
      "4 CARRY",
      "5 SHADOW",
      "6 HEIST",
    ]);
    expect(cards.map((c) => c.status)).toEqual(["NEW", "LOCKED", "LOCKED", "LOCKED", "LOCKED", "LOCKED"]);
    expect(cards.map((c) => c.open)).toEqual([true, false, false, false, false, false]);
    expect(cards.every((c) => c.medal === null)).toBe(true);
  });

  test("a cleared room shows its medal word and BEST n", () => {
    const progress = recordClear(recordClear(freshProgress(), 1, 4), 2, 9);
    const cards = roomCards(progress);
    expect(cards[0]).toMatchObject({ status: "GOLD", medal: "gold", best: "BEST 4", open: true });
    expect(cards[1]).toMatchObject({ status: "SILVER", medal: "silver", best: "BEST 9", open: true });
    expect(cards[2]).toMatchObject({ status: "NEW", medal: null, best: null, open: true });
    expect(cards[3]).toMatchObject({ status: "LOCKED", open: false });
  });

  test("a bronze best", () => {
    const cards = roomCards(recordClear(freshProgress(), 1, 20));
    expect(cards[0]).toMatchObject({ status: "BRONZE", best: "BEST 20" });
  });

  test("every card has a spoken label", () => {
    const cards = roomCards(recordClear(freshProgress(), 1, 4));
    expect(cards[0]?.label).toBe("Room 1 BRIDGE, GOLD, BEST 4");
    expect(cards[1]?.label).toBe("Room 2 LIFT, NEW");
    expect(cards[2]?.label).toBe("Room 3 EARS, LOCKED");
  });
});

describe("openingScreen", () => {
  test("no room parameter opens the title with progress unchanged", () => {
    expect(openingScreen("", freshProgress())).toEqual({ screen: "title", progress: freshProgress() });
  });

  test("a bad room parameter is ignored", () => {
    for (const search of ["?room=0", "?room=7", "?room=abc", "?room=", "?room=2x"]) {
      expect(openingScreen(search, freshProgress()).screen).toBe("title");
    }
  });

  test("?room=4 opens room 4 and unlocks rooms 1 to 4", () => {
    const opened = openingScreen("?room=4", freshProgress());
    expect(opened.screen).toBe(4);
    expect(opened.progress.unlocked).toBe(4);
  });

  test("?room=2 doesn't lock rooms that were already unlocked", () => {
    const opened = openingScreen("?room=2", unlockUpTo(freshProgress(), 5));
    expect(opened.progress.unlocked).toBe(5);
  });
});

describe("playDestination", () => {
  test("opens the first unlocked room that isn't cleared", () => {
    expect(playDestination(freshProgress())).toBe(1);
    expect(playDestination(recordClear(freshProgress(), 1, 4))).toBe(2);
  });

  test("opens the rooms screen when nothing is left", () => {
    let progress = freshProgress();
    for (let room = 1; room <= 6; room++) progress = recordClear(progress, room, 5);
    expect(playDestination(progress)).toBe("rooms");
  });
});
