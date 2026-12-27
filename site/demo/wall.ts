export type Sheet = { file: string; columns: number; tile: number };

export const PHONE: Sheet = { file: "wall.webp", columns: 18, tile: 60 };
export const WIDE: Sheet = { file: "wall-wide.webp", columns: 15, tile: 84 };
export const FRAME_TILES = 5;

export function sizeOf({ columns, tile }: Sheet, count: number) {
  const rows = Math.ceil(count / columns);
  return { rows, width: columns * tile, height: rows * tile };
}

function startOf(tile: number, tiles: number): number {
  const middle = Math.floor(FRAME_TILES / 2);
  return Math.max(0, Math.min(tile - middle, tiles - FRAME_TILES)) + 1;
}

export function frameAt(index: number, count: number, sheet: Sheet) {
  const { columns } = sheet;
  const { rows } = sizeOf(sheet, count);
  const isOnWall = index >= 0;
  const column = isOnWall ? index % columns : Math.floor(columns / 2);
  const row = isOnWall ? Math.floor(index / columns) : Math.floor(rows / 2);
  return { column: startOf(column, columns), row: startOf(row, rows) };
}
