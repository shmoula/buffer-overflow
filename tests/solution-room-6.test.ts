import { expect, test } from "vitest";
import { startRoom } from "../src/world";
import { setColumnsAndCommit, walkOn, walkTo } from "./helpers/play";

test("room 6: lure the listener, bridge, take the data, come back, noise 6", () => {
  let s = setColumnsAndCommit(startRoom(6), [[12, 2]]);
  expect(s.noise).toBe(1);
  s = walkTo(s, 8.5);
  s = setColumnsAndCommit(s, [[7, 1], [8, 1], [9, 1], [10, 1]]);
  expect(s.noise).toBe(5);
  s = walkTo(s, 22.5);
  expect(s.dataTaken).toBe(true);
  s = walkTo(s, 16.5);
  s = setColumnsAndCommit(s, [[12, 1]]);
  expect(s.noise).toBe(6);
  s = walkOn(s, -1);
  expect(s.status).toBe("cleared");
  expect(s.noise).toBe(6);
});
