import { expect, test } from "vitest";
import { startRoom } from "../src/world";
import { setColumnsAndCommit, walkOn, walkTo } from "./helpers/play";

test("room 2, gold: walk to 19.5, raise column 16 to 5, noise 4", () => {
  let s = walkTo(startRoom(2), 19.5);
  s = setColumnsAndCommit(s, [[16, 5]]);
  expect(s.noise).toBe(4);
  s = walkOn(s, 1);
  expect(s.status).toBe("cleared");
  expect(s.noise).toBe(4);
});

test("room 2, stairs: columns 13 to 16 to 2, 3, 4, 5, noise 10", () => {
  let s = setColumnsAndCommit(startRoom(2), [[13, 2], [14, 3], [15, 4], [16, 5]]);
  expect(s.noise).toBe(10);
  s = walkOn(s, 1);
  expect(s.status).toBe("cleared");
  expect(s.noise).toBe(10);
});
