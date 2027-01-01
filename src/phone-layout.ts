/** Vertical and horizontal budgets of the phone room screen. Plain numbers in CSS pixels. */
import type { Layout } from "./layout";

/** iOS blurs what lies closer than this to the top of the screen. */
export const BLUR_EDGE = 88;

const TOP_BAR = 56;
const HINT = 32;
const INK_LINE = 20;
const EDITOR_GAP = 8;
/** The walk or COMMIT and CANCEL row, with the 8 px below it. */
export const BUTTON_ROW = 56 + 8;
const BAR_PADDING = 8;
const BAR_BUTTONS = 3 * 56 + 2 * 8;
const BAR_GAP = 8;

/** Height of top bar, hint, room and editor together. */
export function groupHeight(layout: Layout): number {
  return TOP_BAR + HINT + layout.roomHeight + INK_LINE + EDITOR_GAP + layout.editorHeight;
}

/** Where the group starts: centred between the top safe area and the buttons at the bottom. */
export function groupTop(height: number, layout: Layout, topInset: number): number {
  return topInset + (height - topInset - BUTTON_ROW - groupHeight(layout)) / 2;
}

/** Width of a line of Press Start 2P text, which is as wide as it is tall per character. */
export function textWidth(text: string, font: number): number {
  return text.length * font;
}

/** Room left for the title and NOISE, beside the three top bar buttons. */
export function textSpace(layout: Layout): number {
  return layout.roomWidth - BAR_PADDING - BAR_BUTTONS - BAR_GAP;
}
