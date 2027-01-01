import "@fontsource/press-start-2p/latin-400.css";
import "./style.css";
import { createSound, type Sound } from "./audio";
import { setupWalkInput, walkDirection } from "./input";
import { layoutFor, type Layout } from "./layout";
import { textSpace } from "./phone-layout";
import { commitDrawing, previewCommit } from "./commit";
import { commitSounds, failureSound } from "./sound-triggers";
import { cancelDrawing, dragEditor, inkUsed, pressEditor, releaseEditor, shownWave } from "./editor";
import { setupEditorInput } from "./editor-input";
import { failureLabel, hexPicture, type HexPicture } from "./failure";
import { drawArrow, drawEditor, drawHand, drawHexPicture, drawPause, drawRestart, drawRoom, drawSpeaker } from "./render";
import { isSideways, pauseGame, pauseOnLeave, restartRoom, resumeGame } from "./pause";
import { roomDef, ROOM_HEIGHT, ROOM_WIDTH } from "./room";
import { playTarget, recordClear, type Progress } from "./progress";
import { attemptEnded, countFailedTry, hintFor, noTries, restartCounts, type Tries } from "./hints";
import { resultsView } from "./results";
import { loadProgress, saveProgress, type SaveStorage } from "./save";
import { openingScreen, roomCards } from "./screens";
import { blinkOn, commitBlinks, handAt, handShown, roomRestarted, type RoomMoment } from "./tutorial";
import { canvasSize } from "./viewport";
import { advance, clockSeconds, isStopped, startRoom, type WorldState } from "./world";

function element<T extends HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`Missing ${selector}`);
  return found;
}

const roomCanvas = element<HTMLCanvasElement>("#room");
const roomContext = roomCanvas.getContext("2d");
if (!roomContext) throw new Error("This browser can't draw the game");
const titleText = element("#room-title");
const noiseText = element("#noise");
const hintText = element("#hint");
const walkLeft = element<HTMLButtonElement>("#walk-left");
const walkRight = element<HTMLButtonElement>("#walk-right");

const editorCanvas = element<HTMLCanvasElement>("#editor");
const editorContext = editorCanvas.getContext("2d");
if (!editorContext) throw new Error("This browser can't draw the game");
const inkText = element("#ink-text");
const commitNoiseText = element("#commit-noise");
const cancelButton = element<HTMLButtonElement>("#cancel");
const commitButton = element<HTMLButtonElement>("#commit");

const failedScreen = element("#failed");
const failPicture = element<HTMLCanvasElement>("#fail-picture");
const failPictureContext = failPicture.getContext("2d");
const failReason = element("#fail-reason");

const walkInput = setupWalkInput(walkLeft, walkRight);

function storage(): SaveStorage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
const opening = openingScreen(window.location.search, loadProgress(storage()));
let progress: Progress = opening.progress;
if (opening.screen !== "title") saveProgress(storage(), progress);

type Screen = "title" | "rooms" | "room" | "results";
let screen: Screen = "title";
let state: WorldState = startRoom(typeof opening.screen === "number" ? opening.screen : 1);
const titleScreen = element("#title");
const roomsScreen = element("#rooms");
const gameScreen = element("#app");
const pausedScreen = element("#paused");
const turnScreen = element("#turn");
const resumeButton = element<HTMLButtonElement>("#resume");
const resultsScreen = element("#results");
const cardsBox = element("#cards");
const soundButtons = [...document.querySelectorAll<HTMLButtonElement>(".sound-button")];

function show(next: Screen): void {
  screen = next;
  titleScreen.hidden = next !== "title";
  roomsScreen.hidden = next !== "rooms";
  gameScreen.hidden = next !== "room";
  resultsScreen.hidden = next !== "results";
  if (next !== "room") pausedScreen.hidden = true;
  if (next === "rooms") renderCards();
  if (next === "room") {
    // Sizes are only known once the room is visible.
    applyLayout();
    lastTime = performance.now();
  }
  walkInput.release();
  sound.drawing(null);
}

/** Failed tries per room while the page is open. Not saved. */
let failedTries: Tries = noTries();

/** Tutorial: whether a drawing was started since the room last started or restarted. */
let drawingStarted = false;

function openRoom(room: number): void {
  state = startRoom(room);
  drawingStarted = false;
  // The last room's clock must not look like a restart in the first frame of this one.
  last = { ticks: state.ticks, status: state.status };
  show("room");
}

function showResults(): void {
  const room = state.roomNumber;
  sound.drawing(null);
  sound.roomClear(state.wave);
  progress = recordClear(progress, room, state.noise);
  saveProgress(storage(), progress);
  const view = resultsView(progress, room, state.noise, clockSeconds(state));
  element("#result-heading").textContent = view.heading;
  element("#result-noise").textContent = view.noise;
  const medal = element("#result-medal");
  medal.textContent = view.medal.toUpperCase();
  medal.className = `medal ${view.medal}`;
  element("#result-time").textContent = view.time;
  for (const [id, text] of [["#result-best", view.best], ["#result-gold", view.goldCount]] as const) {
    const line = element(id);
    line.hidden = text === null;
    line.textContent = text ?? "";
  }
  const actions: Record<string, () => void> = {
    retry: () => openRoom(room),
    next: () => openRoom(room + 1),
    rooms: () => show("rooms"),
  };
  element("#result-buttons").replaceChildren(
    ...view.buttons.map((spec) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "text-button";
      button.textContent = spec.text;
      button.setAttribute("aria-label", spec.label);
      button.addEventListener("click", () => actions[spec.id]?.());
      return button;
    }),
  );
  show("results");
  element<HTMLButtonElement>("#result-buttons button").focus();
}

function renderCards(): void {
  cardsBox.replaceChildren(
    ...roomCards(progress).map((card) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = card.open ? "card" : "card locked";
      button.setAttribute("aria-label", card.label);
      if (!card.open) button.setAttribute("aria-disabled", "true");
      const head = document.createElement("span");
      head.textContent = `${card.number} ${card.name}`;
      const status = document.createElement("span");
      status.className = card.medal ? `medal ${card.medal}` : "status";
      status.textContent = card.status;
      button.append(head, status);
      if (card.best) {
        const best = document.createElement("span");
        best.textContent = card.best;
        button.append(best);
      }
      if (card.open) button.addEventListener("click", () => openRoom(card.number));
      return button;
    }),
  );
}

function renderSound(): void {
  for (const button of soundButtons) {
    button.setAttribute("aria-pressed", String(!progress.mute));
    button.setAttribute("aria-label", progress.mute ? "Sound off" : "Sound on");
    const symbol = button.querySelector("canvas");
    if (symbol) drawSpeaker(symbol, !progress.mute);
  }
}

const sound: Sound = createSound(progress.mute);

function toggleSound(): void {
  progress = { ...progress, mute: !progress.mute };
  saveProgress(storage(), progress);
  sound.setMuted(progress.mute);
  // Turning sound on is a tap, so audio may start now.
  sound.unlock();
  renderSound();
}
for (const button of soundButtons) button.addEventListener("click", toggleSound);

// Audio may only start on a tap or key press, and iPhone stops it when the app is left.
for (const type of ["pointerdown", "touchend", "keydown"] as const) {
  window.addEventListener(type, () => sound.unlock(), { capture: true });
}
window.addEventListener("focus", () => sound.unlock());
window.addEventListener("pageshow", () => sound.unlock());
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) sound.unlock();
});

/** Whether the pointer is down in the editor, for the drawing tone. */
let pointerDown = false;
element("#play").addEventListener("click", () => {
  const target = playTarget(progress);
  if (target === "rooms") show("rooms");
  else openRoom(target);
});
element("#open-rooms").addEventListener("click", () => show("rooms"));
element("#back").addEventListener("click", () => {
  show("title");
  // BACK is now hidden and lost focus, so keyboard users would lose their place.
  element<HTMLButtonElement>("#play").focus();
});
let layout: Layout = layoutFor(window.innerWidth, window.innerHeight);
let pixelScale = 1;
let editorScale = 1;

function cancel(): void {
  state = cancelDrawing(state);
  walkInput.release();
}

setupEditorInput(editorCanvas, {
  layout: () => layout,
  press: (column, level) => {
    state = pressEditor(state, column, level);
    if (state.drawing) {
      drawingStarted = true;
      pointerDown = true;
    }
    // Anything held while time stops must be pressed again. A press the editor ignored (locked) stops nothing.
    if (state.frozen) walkInput.release();
  },
  drag: (column, level) => {
    state = dragEditor(state, column, level);
  },
  release: () => {
    pointerDown = false;
    state = releaseEditor(state);
    sound.drawing(null);
  },
});
function commit(): void {
  const before = state;
  state = commitDrawing(state);
  const sounds = commitSounds(before, state);
  if (sounds.commit) sound.commit(sounds.commit.wave, sounds.commit.noise);
  if (sounds.listenerHeard) sound.listenerHeard();
  walkInput.release();
}

cancelButton.addEventListener("click", cancel);
commitButton.addEventListener("click", commit);

function pause(): void {
  state = pauseGame(state);
  walkInput.release();
}
function resume(): void {
  state = resumeGame(state);
  // A key pressed while paused must be pressed again to walk.
  walkInput.release();
  lastTime = performance.now();
}
function restart(): void {
  if (restartCounts(state.status)) failedTries = countFailedTry(failedTries, state.roomNumber);
  state = restartRoom(state);
  // A drawing started at tick 0 would not look like a restart to the frame loop.
  drawingStarted = false;
  walkInput.release();
}
element("#pause").addEventListener("click", pause);
element("#restart").addEventListener("click", restart);
resumeButton.addEventListener("click", resume);
element("#paused-restart").addEventListener("click", restart);
element("#paused-rooms").addEventListener("click", () => show("rooms"));

/** The player looked away: only a room being played pauses. It never resumes by itself. */
function leave(): void {
  if (screen !== "room") return;
  state = pauseOnLeave(state);
  walkInput.release();
  // Hidden pages get no animation frames, so the frame loop can't stop the tone.
  sound.drawing(null);
}
window.addEventListener("blur", leave);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) leave();
});

let sideways = false;
function checkSideways(): void {
  const touch = navigator.maxTouchPoints > 0 || window.matchMedia("(pointer: coarse)").matches;
  const now = isSideways({ width: window.innerWidth, height: window.innerHeight, touch });
  if (now === sideways) return;
  sideways = now;
  turnScreen.hidden = !now;
  // The prompt only blocks the pointer, so the screens under it must also be out of reach of the keyboard.
  for (const covered of [titleScreen, roomsScreen, gameScreen, resultsScreen, pausedScreen]) covered.inert = now;
  if (now) (document.activeElement as HTMLElement | null)?.blur();
  else if (state.paused && !pausedScreen.hidden) resumeButton.focus();
  // Turning it back leaves PAUSED (if a room was being played) or the screen the player was on.
  if (now) leave();
}
window.addEventListener("resize", checkSideways);
window.addEventListener("orientationchange", checkSideways);

// Enter and Space that commit must not also press a focused button, so both the press and the release are swallowed.
const COMMIT_KEYS = new Set(["Enter", "NumpadEnter", "Space"]);
const swallowed = new Set<string>();
window.addEventListener(
  "keydown",
  (e) => {
    // A key held through the clear must not auto-repeat into the focused results button.
    if (screen === "results" && e.repeat && COMMIT_KEYS.has(e.code)) {
      e.preventDefault();
      return;
    }
    if (e.code === "KeyM" && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      if (!e.repeat && !sideways) toggleSound();
      return;
    }
    if (screen !== "room" || sideways) return;
    if (!e.ctrlKey && !e.metaKey && !e.altKey) {
      if (e.code === "KeyP" || e.code === "Escape" || e.code === "KeyR") {
        e.preventDefault();
        if (e.repeat) return;
        if (e.code === "KeyR") restart();
        else if (state.paused) resume();
        else if (e.code === "Escape" && state.drawing) cancel();
        else pause();
        return;
      }
    }
    if (state.paused) return;
    if (!COMMIT_KEYS.has(e.code) || !state.drawing || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    swallowed.add(e.code);
    // Held keys repeat: commit exactly once.
    if (!e.repeat) commit();
  },
  true,
);
window.addEventListener(
  "keyup",
  (e) => {
    if (!swallowed.delete(e.code)) return;
    e.preventDefault();
  },
  true,
);

function px(value: number): string {
  return `${value}px`;
}

/** The picture is made once, when the failure screen opens, and only repainted if the window resizes. */
let failureShown: HexPicture | null = null;

function paintFailPicture(): void {
  if (!failureShown || !failPictureContext) return;
  failPictureContext.setTransform(pixelScale, 0, 0, pixelScale, 0, 0);
  // Empty columns are transparent, so the last picture must not show through.
  failPictureContext.clearRect(0, 0, layout.roomWidth, layout.roomHeight);
  drawHexPicture(failPictureContext, failureShown, layout.tile);
}

function updateFailure(): void {
  if (state.status !== "fell" && state.status !== "seen") {
    if (failureShown) {
      failureShown = null;
      failedScreen.hidden = true;
    }
    return;
  }
  if (failureShown) return;
  failureShown = hexPicture(ROOM_WIDTH, ROOM_HEIGHT, Math.random);
  setText(failReason, failureLabel(state.status));
  failedScreen.hidden = false;
  paintFailPicture();
}

function applyLayout(): void {
  layout = layoutFor(window.innerWidth, window.innerHeight);
  const style = document.documentElement.style;
  style.setProperty("--font", px(layout.font));
  style.setProperty("--tile", px(layout.tile));
  style.setProperty("--room-w", px(layout.roomWidth));
  style.setProperty("--room-h", px(layout.roomHeight));
  style.setProperty("--editor-w", px(layout.editorWidth));
  style.setProperty("--editor-h", px(layout.editorHeight));
  // The editor columns start under column 1, which is tile 4; the ink bar sits to their left.
  style.setProperty("--left-gap", px(4 * layout.tile - layout.inkBar));
  document.body.classList.toggle("computer", layout.mode === "computer");
  document.body.classList.toggle("phone", layout.mode === "phone");
  style.setProperty("--bar-text", px(textSpace(layout)));

  const size = canvasSize({ width: layout.roomWidth, height: layout.roomHeight }, Math.round(window.devicePixelRatio));
  pixelScale = size.scale;
  roomCanvas.width = size.width;
  roomCanvas.height = size.height;
  failPicture.width = size.width;
  failPicture.height = size.height;
  paintFailPicture();

  const editorPixels = canvasSize({ width: layout.editorWidth, height: layout.editorHeight }, Math.round(window.devicePixelRatio));
  editorScale = editorPixels.scale;
  editorCanvas.width = editorPixels.width;
  editorCanvas.height = editorPixels.height;

  const keyCap = layout.mode === "computer";
  const leftArrow = walkLeft.querySelector("canvas");
  const rightArrow = walkRight.querySelector("canvas");
  if (leftArrow) drawArrow(leftArrow, -1, keyCap);
  if (rightArrow) drawArrow(rightArrow, 1, keyCap);
}

const pauseSymbol = element("#pause").querySelector("canvas");
const restartSymbol = element("#restart").querySelector("canvas");
if (pauseSymbol) drawPause(pauseSymbol);
if (restartSymbol) drawRestart(restartSymbol);

/** Show PAUSED while the world is paused, and keep the room underneath out of reach. */
function syncPaused(): void {
  const wasHidden = pausedScreen.hidden;
  pausedScreen.hidden = !state.paused;
  gameScreen.inert = state.paused || sideways;
  if (wasHidden && state.paused) resumeButton.focus();
  if (!wasHidden && !state.paused) (document.activeElement as HTMLElement | null)?.blur();
}

function setText(target: HTMLElement, text: string): void {
  if (target.textContent !== text) target.textContent = text;
}

function updateText(): void {
  const def = roomDef(state.roomNumber);
  setText(titleText, `${def.number} ${def.name}`);
  setText(hintText, hintFor(failedTries, state.roomNumber));
  setText(noiseText, `NOISE ${state.noise}`);
  setText(inkText, `INK ${inkUsed(shownWave(state))}/${def.ink}`);
  setText(commitNoiseText, state.drawing ? `+${previewCommit(state)?.noise ?? 0}` : "");
  const drawing = state.drawing !== null;
  document.body.classList.toggle("drawing", drawing);
  cancelButton.disabled = !drawing;
  commitButton.disabled = !drawing;
  commitButton.classList.toggle(
    "blink-off",
    commitBlinks(progress, state.roomNumber, drawing) && !blinkOn(performance.now() / 1000),
  );
}

let lastTime = performance.now();
let last: RoomMoment = { ticks: 0, status: "playing" };
function frame(now: number): void {
  if (screen !== "room") {
    lastTime = now;
    requestAnimationFrame(frame);
    return;
  }
  // A long gap (a hidden tab, say) must not make the world run ahead.
  const seconds = Math.min((now - lastTime) / 1000, 0.25);
  lastTime = now;
  // Keys held or pressed while the hacker is stopped must not walk when time restarts.
  state = advance(state, seconds, { dir: walkDirection(walkInput, isStopped(state)) });
  syncPaused();
  // A restart (Fell, Seen) happens inside the step, so compare with the end of the last frame.
  if (roomRestarted(last, state)) drawingStarted = false;
  if (attemptEnded(last.status, state.status)) failedTries = countFailedTry(failedTries, state.roomNumber);
  const failure = failureSound(last.status, state.status);
  if (failure === "seen") sound.seen();
  if (failure === "fell") sound.fell();
  // The drawing tone sounds only while the pointer is down in a drawing that is not paused.
  sound.drawing(pointerDown && state.drawing && !state.paused ? state.drawing.wave : null);
  last = { ticks: state.ticks, status: state.status };
  if (state.status === "cleared") {
    showResults();
    requestAnimationFrame(frame);
    return;
  }
  updateText();
  updateFailure();
  roomContext?.setTransform(pixelScale, 0, 0, pixelScale, 0, 0);
  if (roomContext) drawRoom(roomContext, state, layout.tile);
  editorContext?.setTransform(editorScale, 0, 0, editorScale, 0, 0);
  if (editorContext) drawEditor(editorContext, state, layout);
  if (editorContext && state.status === "playing" && handShown(progress, state.roomNumber, drawingStarted)) {
    const hand = handAt(now / 1000);
    drawHand(editorContext, layout, hand.column, hand.down);
  }
  requestAnimationFrame(frame);
}

applyLayout();
renderSound();
show(typeof opening.screen === "number" ? "room" : "title");
checkSideways();
/** A home screen app on iOS can come back from a turn scrolled up; put the page back to the top and work the layout out again. */
function relayout(): void {
  window.scrollTo(0, 0);
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
  applyLayout();
}
function relayoutAfterTurn(): void {
  relayout();
  // iOS may report the new size a moment late.
  window.setTimeout(relayout, 300);
}
window.addEventListener("resize", relayout);
window.addEventListener("orientationchange", relayoutAfterTurn);
document.addEventListener("gesturestart", (e) => e.preventDefault());
document.addEventListener("contextmenu", (e) => e.preventDefault());
requestAnimationFrame(frame);
