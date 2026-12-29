import { canvasSize } from "./viewport";

const canvas = document.querySelector<HTMLCanvasElement>("#game");
const context = canvas?.getContext("2d");
if (!canvas || !context) throw new Error("This browser can't draw the game");

function draw(target: HTMLCanvasElement, ctx: CanvasRenderingContext2D): void {
  const css = { width: window.innerWidth, height: window.innerHeight };
  const size = canvasSize(css, window.devicePixelRatio);
  target.width = size.width;
  target.height = size.height;
  ctx.scale(size.scale, size.scale);
  ctx.fillStyle = "#e8eef2";
  ctx.font = "24px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Ready", css.width / 2, css.height / 2);
}

draw(canvas, context);
window.addEventListener("resize", () => draw(canvas, context));
