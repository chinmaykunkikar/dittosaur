import { colourGap, gap, isPlain } from "./compare";
import type { Kind } from "./kind";
import type { KnownIcon } from "./known-icons";
import { rankScenes, type Scene } from "./scene";
import type { Shape } from "./shape";
import { sameWords } from "./words";

const SAME = 0.05;
export const NEAR = 0.11;
const SHAPE_ALONE = 0.16;
const SHAPE_AND_NAME = 0.25;
const KNOWN = 0.3;
export const WORTH_A_LOOK = 0.35;
const NAMED_WITHIN = 0.05;
const MOST_NAMES = 10;
const RECOLOURED: Record<Kind, number> = { icon: 0.35, picture: 0.07 };
const LOOKS_BLACK = 0.35;
const NEAR_LIMIT = 300;
const SAME_PICTURE = 0.97;
const VERY_LIKE = 0.93;
const ALIKE = 0.76;

export type VerdictKind = "same" | "near" | "drawn" | "named" | "close" | "none";

export type Verdict = {
  of: Kind;
  kind: VerdictKind;
  lead: number | null;
  idea: string | null;
  recoloured: boolean;
  near: [id: number, gap: number][];
  named: number[];
  related: number[];
};

export type StockShape = {
  id: number;
  path: string;
  kind: Kind;
  hash: string;
  words: string[];
  shapes: Shape[];
  scene: Scene | null;
};
export type Query = {
  hash: string;
  words: string[];
  shapes: Shape[];
  scene: Scene | null;
  solid: boolean;
};
export type KnownDrawing = { icon: KnownIcon; shapes: Shape[] };

export function nearest(shapes: Shape[], stock: StockShape[]): [StockShape, number][] {
  return stock
    .filter((s) => s.shapes.length > 0)
    .map((s): [StockShape, number] => [s, gap(shapes, s.shapes)])
    .sort((a, b) => a[1] - b[1]);
}

export function recognise(
  shapes: Shape[],
  known: KnownDrawing[],
  within = KNOWN,
): KnownIcon | null {
  let best: KnownIcon | null = null;
  let distance = within;
  for (const entry of known) {
    const d = gap(shapes, entry.shapes, distance);
    if (d <= distance) [best, distance] = [entry.icon, d];
  }
  return best;
}

export function namesOf(shapes: Shape[], known: KnownDrawing[]): string[] {
  const close: { name: string; away: number }[] = [];
  let most = KNOWN;
  for (const { icon, shapes: drawn } of known) {
    if (icon.words.length === 0) continue;
    const away = gap(shapes, drawn, most);
    if (away > most) continue;
    close.push({ name: icon.name, away });
    most = Math.min(most, away + NAMED_WITHIN);
  }
  const names = close
    .filter(({ away }) => away <= most)
    .sort((a, b) => a.away - b.away)
    .map(({ name }) => name);
  return [...new Set(names)].slice(0, MOST_NAMES);
}

function namedFor({ words }: KnownIcon, stock: StockShape[]): StockShape[] {
  if (words.length === 0) return [];
  return stock
    .filter((s) => words.every((w) => s.words.includes(w)) && s.words.length <= words.length + 1)
    .sort((a, b) => a.words.length - b.words.length);
}

function relatedTo({ words, tags }: KnownIcon, stock: StockShape[]): StockShape[] {
  const near = new Set([...words, ...tags]);
  return stock.filter((s) => s.words.length > 0 && s.words.every((w) => near.has(w)));
}

export function judge(query: Query, stock: StockShape[], known: KnownDrawing[]): Verdict {
  const ranked = nearest(query.shapes, stock);
  const far = new Map(ranked.map(([s, d]) => [s.id, d]));
  const closest = (list: StockShape[]) =>
    list.reduce((a, b) => ((far.get(b.id) ?? 9) < (far.get(a.id) ?? 9) ? b : a));

  const copy = stock.find((s) => s.hash === query.hash);
  const icon = recognise(query.shapes, known);
  const named = icon ? namedFor(icon, stock) : [];
  const related = icon ? relatedTo(icon, stock).filter((s) => !named.includes(s)) : [];
  const [first, distance] = ranked[0] ?? [undefined, 9];

  const answer = (kind: VerdictKind, lead?: StockShape): Verdict => ({
    of: "icon",
    kind,
    lead: lead?.id ?? null,
    idea: icon?.name ?? null,
    recoloured:
      lead !== undefined &&
      (kind === "same" || kind === "near") &&
      isRecoloured("icon", query.shapes, lead.shapes),
    near: ranked.slice(0, NEAR_LIMIT).map(([s, d]) => [s.id, Number(d.toFixed(4))]),
    named: named.map((s) => s.id),
    related: related.map((s) => s.id),
  });

  if (copy) return answer("same", copy);
  if (!first) return answer("none");
  if (distance <= SAME) return answer("same", first);
  if (distance <= NEAR) return answer("near", first);
  if (distance <= SHAPE_AND_NAME && [...named, ...related].includes(first))
    return answer("near", first);

  const called = stock.filter((s) => sameWords(s.words, query.words));
  if (called.length > 0) return answer("named", closest(called));
  if (named.length > 0) return answer("drawn", closest(named));
  const both = ranked.slice(0, 10).find(([s]) => related.includes(s));
  if (both) return answer("close", both[0]);
  if (!query.solid && distance <= SHAPE_ALONE) return answer("close", first);
  return answer("none");
}

function looksBlack(shape: Shape): boolean {
  return isPlain(shape) && shape.light < LOOKS_BLACK;
}

function isRecoloured(kind: Kind, a: Shape[], b: Shape[]): boolean {
  const [mine] = a;
  if (!mine) return false;
  if (kind === "icon" && looksBlack(mine) && b.some(looksBlack)) return false;
  return b.every((theirs) => colourGap(mine, theirs) > RECOLOURED[kind]);
}

export function nearestPictures(scene: Scene, stock: StockShape[]): [StockShape, number][] {
  const drawn = stock.flatMap((s) => (s.scene ? [{ picture: s, scene: s.scene }] : []));
  return rankScenes(scene, drawn).map(([{ picture }, score]) => [picture, 1 - score]);
}

export function judgePicture(query: Query, stock: StockShape[]): Verdict {
  const ranked = query.scene ? nearestPictures(query.scene, stock) : [];
  const [first, away] = ranked[0] ?? [undefined, 1];
  const answer = (kind: VerdictKind, lead?: StockShape): Verdict => ({
    of: "picture",
    kind,
    lead: lead?.id ?? null,
    idea: null,
    recoloured: lead !== undefined && isRecoloured("picture", query.shapes, lead.shapes),
    near: ranked.slice(0, NEAR_LIMIT).map(([s, d]) => [s.id, Number(d.toFixed(4))]),
    named: [],
    related: [],
  });
  const copy = stock.find((s) => s.hash === query.hash);
  if (copy) return answer("same", copy);
  const whole = first && sameProportions(query.scene, first.scene);
  if (whole && 1 - away >= SAME_PICTURE && !isRecoloured("picture", query.shapes, first.shapes)) {
    return answer("same", first);
  }
  if (first && 1 - away >= VERY_LIKE) return answer("near", first);
  const called = stock.find((s) => sameWords(s.words, query.words));
  if (called) return answer("named", called);
  if (first && 1 - away >= ALIKE) return answer("close", first);
  return answer("none");
}

function sameProportions(a: Scene | null, b: Scene | null): boolean {
  if (!a || !b) return false;
  return Math.abs(Math.log((a.width * b.height) / (a.height * b.width))) < 0.06;
}
