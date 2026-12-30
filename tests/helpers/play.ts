/** Plays a solution through the rules in 1/60 s steps. Shared by the solution tests. */
import { commitDrawing } from "../../src/commit";
import { pressEditor, releaseEditor } from "../../src/editor";
import { stepWorld, type WorldState } from "../../src/world";

const LIMIT_STEPS = 60 * 60;

/** Walk until the middle reaches `x` (or passes it), stopping early if the room is over. */
export function walkTo(state: WorldState, x: number): WorldState {
  let s = state;
  for (let i = 0; i < LIMIT_STEPS && s.status === "playing"; i++) {
    const dir = s.x < x ? 1 : -1;
    if ((dir === 1 && s.x >= x) || (dir === -1 && s.x <= x)) break;
    s = stepWorld(s, { dir });
  }
  return s;
}

/** Stand still until the editor is unlocked. */
export function waitForLock(state: WorldState): WorldState {
  let s = state;
  for (let i = 0; i < LIMIT_STEPS && s.lock > 0 && s.status === "playing"; i++) s = stepWorld(s, { dir: 0 });
  return s;
}

/** Walk in one direction until the room is cleared or fails. */
export function walkOn(state: WorldState, dir: -1 | 1): WorldState {
  let s = state;
  for (let i = 0; i < LIMIT_STEPS && s.status === "playing"; i++) s = stepWorld(s, { dir });
  return s;
}

/** Wait for the lock, set the given columns (column, level; in the given order) and commit. */
export function setColumnsAndCommit(state: WorldState, columns: ReadonlyArray<readonly [number, number]>): WorldState {
  let s = waitForLock(state);
  for (const [column, level] of columns) {
    s = pressEditor(s, column, level);
    s = releaseEditor(s);
  }
  return commitDrawing(s);
}
