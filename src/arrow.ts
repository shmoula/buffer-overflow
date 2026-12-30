/** The pixel columns of a ◀ or ▶ triangle. Plain data, so it can be tested without a canvas. */
export interface ArrowColumn {
  x: number;
  /** Height in pixels, centred on the middle row. */
  height: number;
}

export const ARROW_SIZE = 16;

/** Columns run from the narrow tip to the wide base. `direction` is the way the arrow points. */
export function arrowColumns(direction: -1 | 1, keyCap: boolean): ArrowColumn[] {
  const half = keyCap ? 3 : 5;
  const reach = keyCap ? 5 : 8;
  const tip = ARROW_SIZE / 2 + (direction * reach) / 2;
  const columns: ArrowColumn[] = [];
  for (let i = 0; i < reach; i++) {
    const height = Math.round((half * i) / (reach - 1)) * 2 + 1;
    const x = direction === 1 ? tip - 1 - i : tip + i;
    columns.push({ x: Math.round(x), height });
  }
  return columns;
}
