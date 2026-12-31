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
  test("room 1 gold run", () => {
    const view = resultsView(cleared([4]), 1, 4, 12.4);
    expect(view).toMatchObject({
      noise: "NOISE 4",
      medal: "gold",
      best: "BEST 4",
      time: "TIME 0:12",
      target: "GOLD REACHED",
      gotOut: false,
      total: null,
    });
    expect(view.buttons.map((b) => b.id)).toEqual(["retry", "next", "rooms"]);
  });

  test("best is the lowest so far, not this run", () => {
    const view = resultsView(cleared([4]), 1, 8, 70);
    expect(view.noise).toBe("NOISE 8");
    expect(view.best).toBe("BEST 4");
    expect(view.medal).toBe("silver");
    expect(view.target).toBe("GOLD 4");
    expect(view.time).toBe("TIME 1:10");
  });

  test("bronze shows the silver target", () => {
    expect(resultsView(cleared([20]), 1, 20, 5).target).toBe("SILVER 8");
  });

  test("labels speak the results", () => {
    const view = resultsView(cleared([4]), 1, 4, 12);
    expect(view.buttons.map((b) => b.label)).toEqual(["Retry the room", "Next room", "Back to the rooms"]);
  });

  test("room 6 has no NEXT and says YOU GOT OUT, without a total until all are cleared", () => {
    const view = resultsView(cleared([null, null, null, null, null, 6]), 6, 6, 30);
    expect(view.gotOut).toBe(true);
    expect(view.total).toBeNull();
    expect(view.buttons.map((b) => b.id)).toEqual(["retry", "rooms"]);
  });

  test("room 6 with every room cleared shows the total out of gold 48", () => {
    const view = resultsView(cleared([4, 4, 1, 22, 11, 6]), 6, 6, 30);
    expect(view.total).toBe("TOTAL 48 / GOLD 48");
  });

  test("the total adds up the bests, not this run", () => {
    const view = resultsView(cleared([5, 5, 5, 25, 12, 7]), 6, 20, 30);
    expect(view.total).toBe("TOTAL 59 / GOLD 48");
  });

  test("other rooms never show the total or YOU GOT OUT", () => {
    const view = resultsView(cleared([4, 4, 1, 22, 11, 6]), 3, 1, 30);
    expect(view.total).toBeNull();
    expect(view.gotOut).toBe(false);
    expect(view.buttons.map((b) => b.id)).toEqual(["retry", "next", "rooms"]);
  });
});

describe("hintShown", () => {
  test("shown until the room has a best", () => {
    expect(hintShown(freshProgress(), 1)).toBe(true);
    expect(hintShown(cleared([4]), 1)).toBe(false);
    expect(hintShown(cleared([4]), 2)).toBe(true);
  });
});
