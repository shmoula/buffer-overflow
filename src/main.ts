import "@fontsource/press-start-2p/latin-400.css";
import "./style.css";
import { setupWalkInput } from "./input";
import { layoutFor, type Layout } from "./layout";
import { drawArrow, drawRoom } from "./render";
import { roomDef, parseRoomParam } from "./room";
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

const walkInput = setupWalkInput(walkLeft, walkRight);
let state: WorldState = startRoom(parseRoomParam(window.location.search) ?? 1);
let layout: Layout = layoutFor(window.innerWidth, window.innerHeight);
let pixelScale = 1;

function px(value: number): string {
  return `${value}px`;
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
}

let lastTime = performance.now();
function frame(now: number): void {
  // A long gap (a hidden tab, say) must not make the world run ahead.
  const seconds = Math.min((now - lastTime) / 1000, 0.25);
  lastTime = now;
  state = advance(state, seconds, { dir: walkInput.dir() });
  updateText();
  roomContext?.setTransform(pixelScale, 0, 0, pixelScale, 0, 0);
  if (roomContext) drawRoom(roomContext, state, layout.tile);
  requestAnimationFrame(frame);
}

applyLayout();
window.addEventListener("resize", applyLayout);
document.addEventListener("gesturestart", (e) => e.preventDefault());
document.addEventListener("contextmenu", (e) => e.preventDefault());
requestAnimationFrame(frame);
