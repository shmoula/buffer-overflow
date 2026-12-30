import { expect, test } from "vitest";
import { startRoom } from "../src/world";
import { setColumnsAndCommit, walkOn } from "./helpers/play";

test("room 3: column 11 to 2, walk to the door, noise 1", () => {
  let s = setColumnsAndCommit(startRoom(3), [[11, 2]]);
  expect(s.noise).toBe(1);
  expect(s.drone?.mode).toBe("heard");
  s = walkOn(s, 1);
  expect(s.status).toBe("cleared");
  expect(s.noise).toBe(1);
});

test("room 3: walking right without drawing ends in Seen", () => {
  expect(walkOn(startRoom(3), 1).status).toBe("seen");
});
