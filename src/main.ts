import "@fontsource/press-start-2p/latin-400.css";
import "./style.css";
import { setupWalkInput } from "./input";
import { layoutFor, type Layout } from "./layout";
import { cancelDrawing, dragEditor, inkUsed, pressEditor, releaseEditor, shownWave } from "./editor";
import { setupEditorInput } from "./editor-input";
import { failureLabel, hexPicture, type HexPicture } from "./failure";
import { drawArrow, drawEditor, drawHexPicture, drawRoom } from "./render";
import { roomDef, parseRoomParam, ROOM_HEIGHT, ROOM_WIDTH } from "./room";
import { canvasSize } from "./viewport";
import { advance, startRoom, type WorldState } from "./world";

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
const cancelButton = element<HTMLButtonElement>("#cancel");

const failedScreen = element("#failed");
const failPicture = element<HTMLCanvasElement>("#fail-picture");
const failPictureContext = failPicture.getContext("2d");
const failReason = element("#fail-reason");

const walkInput = setupWalkInput(walkLeft, walkRight);
let state: WorldState = startRoom(parseRoomParam(window.location.search) ?? 1);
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
    // Anything held while time stops must be pressed again.
    walkInput.release();
  },
  drag: (column, level) => {
    state = dragEditor(state, column, level);
  },
  release: () => {
    state = releaseEditor(state);
  },
});
cancelButton.addEventListener("click", cancel);
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && state.drawing) {
    e.preventDefault();
    cancel();
  }
});

function px(value: number): string {
  return `${value}px`;
}

/** The picture is made once, when the failure screen opens, and only repainted if the window resizes. */
let failureShown: HexPicture | null = null;

function paintFailPicture(): void {
  if (!failureShown || !failPictureContext) return;
  failPictureContext.setTransform(pixelScale, 0, 0, pixelScale, 0, 0);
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

function setText(target: HTMLElement, text: string): void {
  if (target.textContent !== text) target.textContent = text;
}

function updateText(): void {
  const def = roomDef(state.roomNumber);
  setText(titleText, `${def.number} ${def.name}`);
  setText(hintText, def.hint);
  setText(noiseText, `NOISE ${state.noise}`);
  setText(inkText, `INK ${inkUsed(shownWave(state))}/${def.ink}`);
  const drawing = state.drawing !== null;
  document.body.classList.toggle("drawing", drawing);
  cancelButton.disabled = !drawing;
}

let lastTime = performance.now();
function frame(now: number): void {
  // A long gap (a hidden tab, say) must not make the world run ahead.
  const seconds = Math.min((now - lastTime) / 1000, 0.25);
  lastTime = now;
  // Keys pressed while time is frozen must not walk when it restarts.
  if (state.frozen) walkInput.release();
  state = advance(state, seconds, { dir: walkInput.dir() });
  updateText();
  updateFailure();
  roomContext?.setTransform(pixelScale, 0, 0, pixelScale, 0, 0);
  if (roomContext) drawRoom(roomContext, state, layout.tile);
  editorContext?.setTransform(editorScale, 0, 0, editorScale, 0, 0);
  if (editorContext) drawEditor(editorContext, state, layout);
  requestAnimationFrame(frame);
}

applyLayout();
window.addEventListener("resize", applyLayout);
document.addEventListener("gesturestart", (e) => e.preventDefault());
document.addEventListener("contextmenu", (e) => e.preventDefault());
requestAnimationFrame(frame);
