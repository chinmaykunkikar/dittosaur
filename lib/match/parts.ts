import { type Box, inkBox, type Raster, withoutBackground } from "./raster";

const LONGEST = 2.2;
const LEAST_GAP = 0.15;
const LEAST_GAP_BELOW = 0.08;
const SMALLEST = 0.5;
const LABEL_LENGTH = 1.2;
const SHORT_LABEL = 0.7;
const LINE_HEIGHT = 0.6;
const LETTERS = 3;
const FILLED = 0.8;
const INSET = 0.12;
const MARGIN = 0.12;
const VISIBLE = 40;
const FEWEST_PIXELS = 8;

type Run = { from: number; to: number };
type Along = "x" | "y";

function crop({ px, width }: Raster, box: Box): Raster {
  const out = new Uint8ClampedArray(box.width * box.height * 4);
  for (let y = 0; y < box.height; y++) {
    const start = ((box.y + y) * width + box.x) * 4;
    out.set(px.subarray(start, start + box.width * 4), y * box.width * 4);
  }
  return { px: out, width: box.width, height: box.height };
}

const inside = (outer: Box, box: Box): Box => ({ ...box, x: outer.x + box.x, y: outer.y + box.y });

function runsIn({ px, width }: Raster, box: Box, along: Along): Run[] {
  const length = along === "x" ? box.width : box.height;
  const depth = along === "x" ? box.height : box.width;
  const start = along === "x" ? box.x : box.y;
  const hasInk = (at: number) => {
    for (let d = 0; d < depth; d++) {
      const x = along === "x" ? box.x + at : box.x + d;
      const y = along === "x" ? box.y + d : box.y + at;
      if ((px[(y * width + x) * 4 + 3] ?? 0) > VISIBLE) return true;
    }
    return false;
  };
  const runs: Run[] = [];
  let from = -1;
  for (let at = 0; at <= length; at++) {
    const ink = at < length && hasInk(at);
    if (ink && from < 0) from = at;
    if (!ink && from >= 0) {
      runs.push({ from: start + from, to: start + at });
      from = -1;
    }
  }
  return runs;
}

function boxOf(raster: Raster, within: Box, along: Along, runs: Run[]): Box | null {
  const from = Math.min(...runs.map((run) => run.from));
  const length = Math.max(...runs.map((run) => run.to)) - from;
  const strip =
    along === "x" ? { ...within, x: from, width: length } : { ...within, y: from, height: length };
  const ink = inkBox(crop(raster, strip));
  return ink && inside(strip, ink);
}

const longestOf = ({ width, height }: Box) => Math.max(width, height);
const isCompact = ({ width, height }: Box) => Math.max(width / height, height / width) <= LONGEST;

const isLabel = (label: Box, letters: number, icon: Box) =>
  letters > 1 && label.width >= icon.width * (letters >= LETTERS ? SHORT_LABEL : LABEL_LENGTH);

function beside(raster: Raster, ink: Box, side: "start" | "end"): Box | null {
  const runs = runsIn(raster, ink, "x");
  let best: { box: Box; gap: number } | null = null;
  for (let cut = 1; cut < runs.length - 1; cut++) {
    const [first, last] = [runs.slice(0, cut), runs.slice(cut)];
    const [mine, rest] = side === "start" ? [first, last] : [runs.slice(-cut), runs.slice(0, -cut)];
    const box = boxOf(raster, ink, "x", mine);
    const label = boxOf(raster, ink, "x", rest);
    if (!box || !label) continue;
    if (!isCompact(box)) {
      if (box.width > box.height) break;
      continue;
    }
    const gap = side === "start" ? label.x - box.x - box.width : box.x - label.x - label.width;
    const fits =
      gap >= longestOf(box) * LEAST_GAP &&
      longestOf(box) >= ink.height * SMALLEST &&
      isLabel(label, rest.length, box);
    if (fits && gap >= (best?.gap ?? 0)) best = { box, gap };
  }
  return best?.box ?? null;
}

function above(raster: Raster, ink: Box): Box | null {
  const lines = runsIn(raster, ink, "y");
  const [label] = lines.slice(-1);
  if (!label || lines.length < 2) return null;
  const box = boxOf(raster, ink, "y", lines.slice(0, -1));
  const text = boxOf(raster, ink, "y", [label]);
  if (!box || !text || !isCompact(box)) return null;
  const isText =
    text.height <= box.height * LINE_HEIGHT && runsIn(raster, text, "x").length >= LETTERS;
  return isText && text.y - box.y - box.height >= longestOf(box) * LEAST_GAP_BELOW ? box : null;
}

function filledSurface({ px, width }: Raster, ink: Box): Box | null {
  let covered = 0;
  for (let y = ink.y; y < ink.y + ink.height; y++) {
    for (let x = ink.x; x < ink.x + ink.width; x++) {
      if ((px[(y * width + x) * 4 + 3] ?? 0) > VISIBLE) covered++;
    }
  }
  if (covered < ink.width * ink.height * FILLED) return null;
  const inset = Math.ceil(Math.min(ink.width, ink.height) * INSET);
  return {
    x: ink.x + inset,
    y: ink.y + inset,
    width: ink.width - inset * 2,
    height: ink.height - inset * 2,
  };
}

function withMargin(box: Box, { width, height }: Raster): Box {
  const margin = Math.max(1, Math.round(longestOf(box) * MARGIN));
  const x = Math.max(0, box.x - margin);
  const y = Math.max(0, box.y - margin);
  return {
    x,
    y,
    width: Math.min(width, box.x + box.width + margin) - x,
    height: Math.min(height, box.y + box.height + margin) - y,
  };
}

function partsOn(raster: Raster, isSurface: boolean): Box[] {
  const bare = withoutBackground(raster, true);
  const ink = bare && inkBox(bare);
  if (!ink) return [];
  const apart = [beside(bare, ink, "start"), beside(bare, ink, "end"), above(bare, ink)];
  const found = apart.filter((box) => box !== null);
  const whole = isSurface && found.length === 0 && isCompact(ink) ? [ink] : [];
  const boxes = [...found, ...whole].filter((box) => longestOf(box) >= FEWEST_PIXELS);
  if (boxes.length > 0 || isSurface) return boxes.map((box) => withMargin(box, raster));
  const surface = filledSurface(bare, ink);
  if (!surface || Math.min(surface.width, surface.height) < FEWEST_PIXELS) return [];
  return partsOn(crop(raster, surface), true).map((box) => inside(surface, box));
}

export function iconsIn(raster: Raster): Box[] {
  return partsOn(raster, false);
}
