import { expect, test } from "vitest";
import { startRoom } from "../src/world";
import { setColumnsAndCommit, walkOn, walkTo } from "./helpers/play";

test("room 4: columns 1 to 10 to 1, carry it, noise 22", () => {
  let s = setColumnsAndCommit(startRoom(4), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((c) => [c, 1] as const));
  expect(s.noise).toBe(10);
  s = walkTo(s, 13.5);
  expect(s.status).toBe("playing");
  // Lower first so that the ink comes back, then raise.
  const lower = [1, 2, 3, 4, 5, 6].map((c) => [c, 0] as const);
  const raise = [11, 12, 13, 14, 15, 16].map((c) => [c, 1] as const);
  s = setColumnsAndCommit(s, [...lower, ...raise]);
  expect(s.noise).toBe(22);
  s = walkOn(s, 1);
  expect(s.status).toBe("cleared");
  expect(s.noise).toBe(22);
});
