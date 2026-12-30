/** Pointer input for the editor canvas: one pointer at a time, mapped to a column and a level. */
import { editorColumnAt, editorLevelAt } from "./editor";
import type { Layout } from "./layout";

export interface EditorHandlers {
  layout(): Layout;
  press(column: number, level: number): void;
  drag(column: number, level: number): void;
  release(): void;
}

export function setupEditorInput(canvas: HTMLCanvasElement, handlers: EditorHandlers): void {
  let activeId: number | null = null;

  const point = (e: PointerEvent): { column: number; level: number } => {
    const layout = handlers.layout();
    const rect = canvas.getBoundingClientRect();
    // The canvas is laid out at its logical size; scale in case CSS shrank it.
    const scaleX = rect.width > 0 ? layout.editorWidth / rect.width : 1;
    const scaleY = rect.height > 0 ? layout.editorHeight / rect.height : 1;
    const localX = (e.clientX - rect.left) * scaleX - layout.inkBar;
    const localY = (e.clientY - rect.top) * scaleY;
    return { column: editorColumnAt(localX, layout.column), level: editorLevelAt(localY, layout.row) };
  };

  canvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    // One finger draws: a second pointer, or a mouse button other than the main one, is ignored.
    if (activeId !== null || !e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
    activeId = e.pointerId;
    canvas.setPointerCapture(e.pointerId);
    const { column, level } = point(e);
    handlers.press(column, level);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerId !== activeId) return;
    e.preventDefault();
    const { column, level } = point(e);
    handlers.drag(column, level);
  });
  const end = (e: PointerEvent): void => {
    if (e.pointerId !== activeId) return;
    activeId = null;
    handlers.release();
  };
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);
  canvas.addEventListener("lostpointercapture", end);
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  canvas.addEventListener("selectstart", (e) => e.preventDefault());
  canvas.addEventListener("dragstart", (e) => e.preventDefault());
}
