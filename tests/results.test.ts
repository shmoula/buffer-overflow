import { describe, expect, test } from "vitest";
import { freshProgress, recordClear, type Progress } from "../src/progress";
import { hintShown, resultsView } from "../src/results";

function cleared(bests: readonly (number | null)[]): Progress {
  let progress = freshProgress();
  bests.forEach((best, index) => {
    if (best !== null) progress = recordClear(progress, index + 1, best);
  });
  return progress;
}

describe("resultsView", () => {
  test("gold: the noise line names nothing more to aim for", () => {
    const view = resultsView(cleared([4]), 1, 4, 12.4);
    expect(view).toMatchObject({ heading: "ROOM CLEAR", medal: "gold", noise: "NOISE 4", time: "TIME 0:12", best: null, goldCount: null });
    expect(view.buttons.map((b) => b.id)).toEqual(["retry", "next", "rooms"]);
  });

  test("silver names the gold target", () => {
    expect(resultsView(cleared([8]), 1, 8, 70)).toMatchObject({ medal: "silver", noise: "NOISE 8 - GOLD AT 4", time: "TIME 1:10" });
  });

  test("bronze names the silver target", () => {
    expect(resultsView(cleared([20]), 1, 20, 5)).toMatchObject({ medal: "bronze", noise: "NOISE 20 - SILVER AT 8" });
  });

  test("the longest noise line is a bronze one in room 4", () => {
    expect(resultsView(cleared([null, null, null, 100]), 4, 100, 5).noise).toBe("NOISE 100 - SILVER AT 28");
  });

  test("BEST shows when an earlier run was lower than this one", () => {
    const view = resultsView(cleared([4]), 1, 6, 30);
    expect(view.best).toBe("BEST 4");
    expect(view.noise).toBe("NOISE 6 - GOLD AT 4");
  });

  test("BEST is hidden for a first clear, an equal run and a new best", () => {
    expect(resultsView(cleared([9]), 1, 9, 30).best).toBeNull();
    expect(resultsView(recordClear(cleared([4]), 1, 4), 1, 4, 30).best).toBeNull();
    expect(resultsView(recordClear(cleared([9]), 1, 5), 1, 5, 30).best).toBeNull();
  });

  test("labels speak the results", () => {
    const view = resultsView(cleared([4]), 1, 4, 12);
    expect(view.buttons.map((b) => b.label)).toEqual(["Retry the room", "Next room", "Back to the rooms"]);
  });

  test("room 6 says ALL ROOMS CLEAR, has no NEXT and counts gold rooms", () => {
    const view = resultsView(cleared([4, 9, 1, 30, 11, 6]), 6, 6, 30);
    expect(view.heading).toBe("ALL ROOMS CLEAR");
    expect(view.goldCount).toBe("GOLD 4 OF 6");
    expect(view.buttons.map((b) => b.id)).toEqual(["retry", "rooms"]);
  });

  test("room 6 with every room gold", () => {
    expect(resultsView(cleared([4, 4, 1, 22, 11, 6]), 6, 6, 30).goldCount).toBe("GOLD 6 OF 6");
  });

  test("room 6 counts bests, not this run, and can be zero", () => {
    expect(resultsView(cleared([null, null, null, null, null, 6]), 6, 20, 30).goldCount).toBe("GOLD 1 OF 6");
    expect(resultsView(cleared([null, null, null, null, null, 7]), 6, 7, 30).goldCount).toBe("GOLD 0 OF 6");
  });

  test("other rooms keep ROOM CLEAR and no gold count", () => {
    const view = resultsView(cleared([4, 4, 1, 22, 11, 6]), 3, 1, 30);
    expect(view).toMatchObject({ heading: "ROOM CLEAR", goldCount: null });
  });
});

describe("hintShown", () => {
  test("shown until the room has a best", () => {
    expect(hintShown(freshProgress(), 1)).toBe(true);
    expect(hintShown(cleared([4]), 1)).toBe(false);
    expect(hintShown(cleared([4]), 2)).toBe(true);
  });
});
