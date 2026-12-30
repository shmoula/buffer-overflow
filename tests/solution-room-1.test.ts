import { expect, test } from "vitest";
import { startRoom } from "../src/world";
import { setColumnsAndCommit, walkOn } from "./helpers/play";

test("room 1: fill columns 7 to 10, walk to the door with noise 4", () => {
  let s = setColumnsAndCommit(startRoom(1), [[7, 1], [8, 1], [9, 1], [10, 1]]);
  expect(s.noise).toBe(4);
  s = walkOn(s, 1);
  expect(s.status).toBe("cleared");
  expect(s.noise).toBe(4);
});
