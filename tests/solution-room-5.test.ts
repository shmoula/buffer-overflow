import { expect, test } from "vitest";
import { startRoom } from "../src/world";
import { setColumnsAndCommit, walkOn, walkTo } from "./helpers/play";

test("room 5: shade at column 11, then column 10, noise 11", () => {
  let s = walkTo(startRoom(5), 8.5);
  s = setColumnsAndCommit(s, [[11, 7]]);
  expect(s.noise).toBe(6);
  s = walkTo(s, 13.5);
  expect(s.status).toBe("playing");
  s = setColumnsAndCommit(s, [[10, 6]]);
  expect(s.noise).toBe(11);
  s = walkOn(s, 1);
  expect(s.status).toBe("cleared");
  expect(s.noise).toBe(11);
});

test("room 5: walking right without drawing ends in Seen", () => {
  expect(walkOn(startRoom(5), 1).status).toBe("seen");
});
