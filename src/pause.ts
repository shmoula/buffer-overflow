/** Pausing, restarting and leaving the game: plain rules on a world state. */
import { startRoom, type WorldState } from "./world";

/** P, Esc when not drawing, or the pause button. Only a room being played can be paused. */
export function pauseGame(state: WorldState): WorldState {
  if (state.status !== "playing" || state.paused) return state;
  return { ...state, paused: true };
}

/** RESUME. A drawing stays, and keeps the world frozen. */
export function resumeGame(state: WorldState): WorldState {
  if (!state.paused) return state;
  return { ...state, paused: false };
}

/**
 * The player looked away: the tab was hidden, the window lost focus or the phone turned sideways.
 * During the failure screen PAUSED waits until the room has restarted. Nothing resumes by itself.
 */
export function pauseOnLeave(state: WorldState): WorldState {
  if (state.status === "playing") return pauseGame(state);
  if (state.status === "cleared" || state.pauseQueued) return state;
  return { ...state, pauseQueued: true };
}

/** R, the restart button or RESTART: starting wave, hacker, drones, noise, lock and clock. */
export function restartRoom(state: WorldState): WorldState {
  if (state.status === "cleared") return state;
  return startRoom(state.roomNumber);
}

export interface WindowShape {
  width: number;
  height: number;
  /** A touch screen. */
  touch: boolean;
}

/** A touch screen in landscape with a height under 500 px: TURN YOUR PHONE. */
export function isSideways({ width, height, touch }: WindowShape): boolean {
  return touch && width > height && height < 500;
}
