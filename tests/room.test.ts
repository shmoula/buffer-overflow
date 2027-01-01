import { describe, expect, test } from "vitest";
import { TUNING } from "../src/tuning";
import {
  ROOMS,
  columnOfTile,
  levelAt,
  parseRoomParam,
  roomTerrain,
  tileOfColumn,
} from "../src/room";

describe("tuning", () => {
  test("holds every tune value from the spec", () => {
    expect(TUNING.walkSpeed).toBe(4);
    expect(TUNING.lockSeconds).toBe(1);
    expect(TUNING.reachBase).toBe(1);
    expect(TUNING.reachNoiseDivisor).toBe(2);
    expect(TUNING.lightRatioMin).toBe(0.4);
    expect(TUNING.lightRatioMax).toBe(1.2);
    expect(TUNING.seenSeconds).toBe(0.4);
    expect(TUNING.heardSeconds).toBe(0.5);
    expect(TUNING.flySpeed).toBe(2);
    expect(TUNING.lookSeconds).toBe(2);
    expect(TUNING.silverTargets).toEqual([8, 10, 4, 28, 16, 12]);
  });

  test("holds the sound values", () => {
    const s = TUNING.sound;
    expect(s.drawing).toEqual({ gain: 0.3, frequency: 131 });
    expect(s.commit).toEqual({ gain: 0.6, fadeSeconds: 0.4 });
    expect(s.thump).toEqual({ type: "sine", frequency: 60, seconds: 0.15, gainBase: 0.15, gainPerNoise: 0.01, gainMax: 0.5 });
    expect(s.listenerBeeps).toEqual({ type: "square", frequencies: [660, 880], seconds: 0.08, gain: 0.12 });
    expect(s.seen).toEqual({ seconds: 0.5, gain: 0.2 });
    expect(s.fell).toEqual({ type: "square", fromFrequency: 440, toFrequency: 110, seconds: 0.5, gain: 0.15 });
    expect(s.clear.gain).toBe(0.2);
  });
});

describe("rooms", () => {
  test("there are six, in order, with names and hints", () => {
    expect(ROOMS.map((r) => `${r.number} ${r.name}`)).toEqual([
      "1 BRIDGE",
      "2 LIFT",
      "3 EARS",
      "4 CARRY",
      "5 SHADOW",
      "6 HEIST",
    ]);
    expect(ROOMS.map((r) => r.hints[0])).toEqual([
      "DRAW TO FILL THE HOLE",
      "STEPS OF 1 ONLY",
      "IT HEARS YOU. USE THAT.",
      "16 HOLES. 10 INK.",
      "IT'S DEAF. MAKE SHADE.",
      "GRAB DATA. GET BACK.",
    ]);
    expect(ROOMS.map((r) => r.hints.length)).toEqual([1, 3, 3, 3, 3, 3]);
  });

  test("starting waves", () => {
    const waves = ROOMS.map((r) => r.wave.join(""));
    expect(waves).toEqual([
      "1111110000111111",
      "1111111111111111",
      "1111111111111111",
      "0000000000000000",
      "1111111111111111",
      "1111110000111111",
    ]);
  });

  test("ledges are level 1 except room 2's right ledge at 6", () => {
    expect(ROOMS.map((r) => [r.leftLedge, r.rightLedge])).toEqual([
      [1, 1],
      [1, 6],
      [1, 1],
      [1, 1],
      [1, 1],
      [1, 1],
    ]);
  });

  test("ink and gold targets", () => {
    expect(ROOMS.map((r) => r.ink)).toEqual([16, 28, 24, 10, 28, 24]);
    expect(ROOMS.map((r) => r.gold)).toEqual([4, 4, 1, 22, 11, 6]);
  });

  test("drones", () => {
    expect(ROOMS.map((r) => r.drone)).toEqual([
      null,
      null,
      { kind: "listener", x: 14, facing: -1 },
      null,
      { kind: "sentry", x: 18, facing: -1 },
      { kind: "listener", x: 15, facing: -1 },
    ]);
  });

  test("door and data tiles", () => {
    expect(ROOMS.map((r) => r.doorTile)).toEqual([22, 22, 22, 22, 22, 1]);
    expect(ROOMS.map((r) => r.dataTile)).toEqual([null, null, null, null, null, 22]);
  });
});

describe("tiles and columns", () => {
  test("column 1 is tile 4 and column 16 is tile 19", () => {
    expect(tileOfColumn(1)).toBe(4);
    expect(tileOfColumn(16)).toBe(19);
    expect(columnOfTile(4)).toBe(1);
    expect(columnOfTile(19)).toBe(16);
  });

  test("ledge tiles are not columns", () => {
    expect(columnOfTile(3)).toBeNull();
    expect(columnOfTile(20)).toBeNull();
    expect(columnOfTile(0)).toBeNull();
    expect(columnOfTile(23)).toBeNull();
  });
});

describe("ground level", () => {
  test("room 1: ledges, wave columns and the hole", () => {
    const t = roomTerrain(ROOMS[0]!);
    expect(levelAt(t, 0)).toBe(1);
    expect(levelAt(t, 3)).toBe(1);
    expect(levelAt(t, 9)).toBe(1); // column 6
    expect(levelAt(t, 10)).toBe(0); // column 7
    expect(levelAt(t, 13)).toBe(0); // column 10
    expect(levelAt(t, 14)).toBe(1); // column 11
    expect(levelAt(t, 23)).toBe(1);
  });

  test("room 2's right ledge is level 6", () => {
    const t = roomTerrain(ROOMS[1]!);
    expect(levelAt(t, 19)).toBe(1);
    expect(levelAt(t, 20)).toBe(6);
    expect(levelAt(t, 23)).toBe(6);
  });

  test("outside the room is a solid wall", () => {
    const t = roomTerrain(ROOMS[0]!);
    expect(levelAt(t, -1)).toBe(Infinity);
    expect(levelAt(t, 24)).toBe(Infinity);
  });
});

describe("?room=N", () => {
  test("accepts 1 to 6", () => {
    for (let n = 1; n <= 6; n++) expect(parseRoomParam(`?room=${n}`)).toBe(n);
    expect(parseRoomParam("?x=1&room=4")).toBe(4);
  });

  test("ignores anything else", () => {
    for (const q of ["", "?room=0", "?room=7", "?room=", "?room=abc", "?room=2.5", "?room=-1", "?room=02", "?room=3x"]) {
      expect(parseRoomParam(q)).toBeNull();
    }
  });
});
