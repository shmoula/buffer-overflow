/** Walking input: held keys and the held ◀ ▶ buttons. */

export interface WalkInput {
  /** The direction held now: -1 left, 0 none, 1 right. */
  dir(): -1 | 0 | 1;
  /** Let go of everything. */
  release(): void;
}

/**
 * The direction to walk this frame. While the world is frozen, whatever the cause,
 * everything is let go, so the player has to press again once time restarts.
 */
export function walkDirection(input: WalkInput, frozen: boolean): -1 | 0 | 1 {
  if (frozen) input.release();
  return input.dir();
}

const LEFT_KEYS = new Set(["ArrowLeft", "KeyA"]);
const RIGHT_KEYS = new Set(["ArrowRight", "KeyD"]);

export function setupWalkInput(leftButton: HTMLElement, rightButton: HTMLElement): WalkInput {
  const keys = new Set<string>();
  let held: { side: -1 | 1; pointerId: number } | null = null;
  const touches = new Set<number>();

  const release = (): void => {
    keys.clear();
    held = null;
    leftButton.classList.remove("held");
    rightButton.classList.remove("held");
  };
  const dir = (): -1 | 0 | 1 => {
    if (held) return held.side;
    const left = [...keys].some((k) => LEFT_KEYS.has(k));
    const right = [...keys].some((k) => RIGHT_KEYS.has(k));
    return left === right ? 0 : left ? -1 : 1;
  };

  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    // Auto-repeat is not a new press: after a stop, the player must press again.
    if (e.repeat) {
      if (LEFT_KEYS.has(e.code) || RIGHT_KEYS.has(e.code)) e.preventDefault();
      return;
    }
    if (LEFT_KEYS.has(e.code) || RIGHT_KEYS.has(e.code)) {
      keys.add(e.code);
      e.preventDefault();
    }
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  window.addEventListener("blur", release);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) release();
  });

  // A second finger anywhere stops the walk. Counted before the buttons see the press.
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (e.pointerType !== "touch") return;
      touches.add(e.pointerId);
      if (touches.size > 1) release();
    },
    true,
  );
  const lift = (e: PointerEvent): void => {
    touches.delete(e.pointerId);
    if (held && held.pointerId === e.pointerId) release();
  };
  window.addEventListener("pointerup", lift);
  window.addEventListener("pointercancel", lift);

  for (const [button, side] of [[leftButton, -1], [rightButton, 1]] as const) {
    button.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      if (touches.size > 1) return;
      // Touch pointers are captured by the button; let go so that sliding off is noticed.
      if (button.hasPointerCapture(e.pointerId)) button.releasePointerCapture(e.pointerId);
      held = { side, pointerId: e.pointerId };
      button.classList.add("held");
    });
    button.addEventListener("pointerleave", (e) => {
      if (held && held.pointerId === e.pointerId) release();
    });
    button.addEventListener("contextmenu", (e) => e.preventDefault());
    button.addEventListener("selectstart", (e) => e.preventDefault());
    button.addEventListener("dragstart", (e) => e.preventDefault());
  }

  return { dir, release };
}
