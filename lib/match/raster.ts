const TRANSPARENT = 40;
const PLAIN_EDGE = 0.94;
const PLAIN_ENOUGH = 0.5;
const PLAIN_CORNERS = 0.05;

export type Raster = { px: Uint8ClampedArray; width: number; height: number };
export type Box = { x: number; y: number; width: number; height: number };

export function strengthened(raster: Raster): Raster {
  let strongest = 0;
  for (let i = 3; i < raster.px.length; i += 4) strongest = Math.max(strongest, raster.px[i] ?? 0);
  if (strongest === 0 || strongest > 128) return raster;
  const px = raster.px.map((value, i) => (i % 4 === 3 ? (value * 255) / strongest : value));
  return { ...raster, px };
}

export function inkBox({ px, width, height }: Raster): Box | null {
  let left = width;
  let top = height;
  let right = -1;
  let bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if ((px[(y * width + x) * 4 + 3] ?? 0) <= TRANSPARENT) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  if (right < 0) return null;
  return { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
}

function edgeOffsets({ width }: Raster, box: Box): number[] {
  const at = (x: number, y: number) => ((box.y + y) * width + box.x + x) * 4;
  const out: number[] = [];
  for (let x = 0; x < box.width; x++) out.push(at(x, 0), at(x, box.height - 1));
  for (let y = 0; y < box.height; y++) out.push(at(0, y), at(box.width - 1, y));
  return out;
}

type Colour = number[];
type Pixels = { at: number[]; px: Uint8ClampedArray };

function middleColour({ at, px }: Pixels): Colour {
  return [0, 1, 2].map(
    (c) => at.map((i) => px[i + c] ?? 0).sort((a, b) => a - b)[at.length >> 1] ?? 0,
  );
}

function awayFrom(paper: Colour, px: Uint8ClampedArray): (i: number) => number {
  const at = (i: number) => px[i] ?? 0;
  return (i) =>
    at(i + 3) === 0 ? 0 : Math.max(...paper.map((value, c) => Math.abs(at(i + c) - value)));
}

function plainShare(paper: Colour, { at, px }: Pixels): number {
  const away = awayFrom(paper, px);
  return at.filter((i) => away(i) < 14).length / at.length;
}

function cornerColour({ px, width }: Raster, box: Box): Colour | null {
  const [left, top] = [box.x, box.y];
  const [right, bottom] = [box.x + box.width - 1, box.y + box.height - 1];
  const corners = [
    [left, top],
    [right, top],
    [left, bottom],
    [right, bottom],
  ].map(([x = 0, y = 0]) => (y * width + x) * 4);
  const colour = middleColour({ at: corners, px });
  return plainShare(colour, { at: corners, px }) >= 0.75 ? colour : null;
}

function paperOf(raster: Raster, box: Box, edge: Pixels, pasted: boolean): Colour | null {
  const corner = pasted ? cornerColour(raster, box) : null;
  if (corner && plainShare(corner, edge) >= PLAIN_CORNERS) return corner;
  const middle = middleColour(edge);
  const enough = pasted ? PLAIN_ENOUGH : PLAIN_EDGE;
  return plainShare(middle, edge) >= enough ? middle : null;
}

export function withoutBackground(raster: Raster, pasted = false): Raster | null {
  const box = inkBox(raster);
  if (!box) return null;
  const { px, width, height } = raster;
  const edge = { at: edgeOffsets(raster, box), px };
  if (edge.at.filter((i) => (px[i + 3] ?? 0) > 250).length < edge.at.length * 0.98) return null;
  const paper = paperOf(raster, box, edge, pasted);
  if (!paper) return null;

  const fromPaper = awayFrom(paper, px);
  let furthest = 40;
  for (let i = 0; i < width * height * 4; i += 4) furthest = Math.max(furthest, fromPaper(i));
  const out = new Uint8ClampedArray(px);
  for (let i = 0; i < width * height * 4; i += 4) {
    out[i + 3] = (Math.max(0, fromPaper(i) - 8) / (furthest * 0.55)) * 255;
  }
  return { px: out, width, height };
}

export function touchesEdge(raster: Raster): boolean {
  const area = inkBox(raster);
  const bare = area && withoutBackground(raster, true);
  const ink = bare && inkBox(bare);
  if (!area || !ink) return false;
  return (
    ink.x === area.x ||
    ink.y === area.y ||
    ink.x + ink.width === area.x + area.width ||
    ink.y + ink.height === area.y + area.height
  );
}
