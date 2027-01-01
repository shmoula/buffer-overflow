import { describe, expect, test } from "vitest";
import { layoutFor } from "../src/layout";
import { ROOMS } from "../src/room";
import { groupTop, groupHeight, textSpace, textWidth, BLUR_EDGE, BUTTON_ROW } from "../src/phone-layout";

describe("phone group placement", () => {
  test("the group is centred between the top inset and the buttons", () => {
    const l = layoutFor(390, 844);
    const free = 844 - BUTTON_ROW - groupHeight(l);
    expect(groupTop(844, l, 0)).toBeCloseTo(free / 2);
  });

  test("a top safe area moves the free space, not the centring", () => {
    const l = layoutFor(390, 844);
    expect(groupTop(844, l, 47) - groupTop(844, l, 0)).toBeCloseTo(47 - 23.5);
  });

  test.each([844, 797])("390×%i: the top bar starts at least 88 px from the top", (h) => {
    expect(groupTop(h, layoutFor(390, h), 0)).toBeGreaterThanOrEqual(BLUR_EDGE);
  });

  test("the iPhone 390×844 group starts near 150 px with the status bar area", () => {
    expect(groupTop(844, layoutFor(390, 844), 47)).toBeGreaterThan(140);
  });

  test.each([[360, 640], [375, 667], [375, 812], [390, 844]])("%i×%i: the group and buttons fit the height", (w, h) => {
    const l = layoutFor(w, h);
    expect(groupTop(h, l, 0)).toBeGreaterThanOrEqual(0);
    expect(groupHeight(l) + BUTTON_ROW).toBeLessThanOrEqual(h);
  });
});

describe("phone top bar text", () => {
  test.each([[360], [375], [390]])("at %i px wide every title and a three-digit noise fit on one line", (w) => {
    const l = layoutFor(w, 844);
    const longest = Math.max(
      textWidth("NOISE 999", l.font),
      ...ROOMS.map((r) => textWidth(`${r.number} ${r.name}`, l.font)),
    );
    expect(longest).toBeLessThanOrEqual(textSpace(l));
  });
});
