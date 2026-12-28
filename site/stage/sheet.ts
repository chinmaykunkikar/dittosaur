export const SHEET = { file: "icons.webp", columns: 14, tile: 84, face: 80 };

export type Cells = { ids: number[]; shaded: number[] };

export function cellOf(place: number) {
  return {
    x: (place % SHEET.columns) * SHEET.tile,
    y: Math.floor(place / SHEET.columns) * SHEET.tile,
  };
}

export function sheetSize({ ids, shaded }: Cells) {
  const rows = Math.ceil((ids.length + shaded.length) / SHEET.columns);
  return { width: SHEET.columns * SHEET.tile, height: rows * SHEET.tile };
}
