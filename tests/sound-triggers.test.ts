import { describe, expect, it } from "vitest";
import { commitDrawing } from "../src/commit";
import { pressEditor, releaseEditor } from "../src/editor";
import { pauseGame } from "../src/pause";
import { commitSounds, failureSound } from "../src/sound-triggers";
import { startRoom, type WorldState } from "../src/world";

/** Draw one column at a level in a room and release, ready to commit. */
function drawn(room: number, column: number, level: number): WorldState {
  return releaseEditor(pressEditor(startRoom(room), column, level));
}

function commitWith(before: WorldState) {
  return { before, after: commitDrawing(before) };
}

describe("commitSounds", () => {
  it("plays the commit tone with the drawn wave and its noise", () => {
    const { before, after } = commitWith(drawn(1, 7, 1));
    const sounds = commitSounds(before, after);
    expect(sounds.commit).toEqual({ wave: before.drawing?.wave, noise: 1 });
    expect(sounds.listenerHeard).toBe(false);
  });

  it("beeps when a listener hears the commit", () => {
    // Room 3: listener at x = 14. Column 11 is tile 14, so the source is 14.5.
    const { before, after } = commitWith(drawn(3, 11, 2));
    const sounds = commitSounds(before, after);
    expect(sounds.commit?.noise).toBe(1);
    expect(sounds.listenerHeard).toBe(true);
  });

  it("makes no beeps for a commit out of the listener's reach", () => {
    // Column 1 is tile 4: source 4.5, 9.5 tiles from the listener, reach 1.5.
    const { before, after } = commitWith(drawn(3, 1, 2));
    const sounds = commitSounds(before, after);
    expect(sounds.commit).not.toBeNull();
    expect(sounds.listenerHeard).toBe(false);
  });

  it("makes no beeps near a sentry, which is deaf", () => {
    // Room 5: sentry at x = 18. Column 15 is tile 18.
    const { before, after } = commitWith(drawn(5, 15, 2));
    const sounds = commitSounds(before, after);
    expect(sounds.commit?.noise).toBe(1);
    expect(sounds.listenerHeard).toBe(false);
  });

  it("makes no sound when the room has no drone", () => {
    const { before, after } = commitWith(drawn(1, 7, 1));
    expect(commitSounds(before, after).listenerHeard).toBe(false);
  });

  it("makes no sound for an unchanged wave", () => {
    const { before, after } = commitWith(drawn(1, 1, 1));
    expect(after.noise).toBe(0);
    expect(commitSounds(before, after)).toEqual({ commit: null, listenerHeard: false });
  });

  it("makes no sound for a paused commit", () => {
    const before = pauseGame(drawn(3, 11, 2));
    const after = commitDrawing(before);
    expect(after.drawing).not.toBeNull();
    expect(commitSounds(before, after)).toEqual({ commit: null, listenerHeard: false });
  });

  it("makes no sound without a drawing", () => {
    const state = startRoom(3);
    expect(commitSounds(state, commitDrawing(state))).toEqual({ commit: null, listenerHeard: false });
  });
});

describe("failureSound", () => {
  const playing = startRoom(1);

  it("sounds Seen once, when the room goes from playing to seen", () => {
    expect(failureSound("playing", "seen")).toBe("seen");
  });

  it("sounds Fell once, when the room goes from playing to fell", () => {
    expect(failureSound("playing", "fell")).toBe("fell");
  });

  it("stays silent while the failure screen shows", () => {
    expect(failureSound("seen", "seen")).toBeNull();
    expect(failureSound("fell", "fell")).toBeNull();
  });

  it("stays silent when playing continues, restarts or clears", () => {
    expect(failureSound(playing.status, "playing")).toBeNull();
    expect(failureSound("seen", "playing")).toBeNull();
    expect(failureSound("playing", "cleared")).toBeNull();
  });
});
