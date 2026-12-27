import { isPlain, unpackShapes } from "./compare";
import type { Drawing, Part } from "./drawing";
import type { Kind } from "./kind";
import { type Place, suggestPlace } from "./place";
import type { Box } from "./raster";
import { unpackScene } from "./scene";
import type { Shape } from "./shape";
import {
  judge,
  judgePicture,
  type KnownDrawing,
  NEAR,
  nearest,
  nearestPictures,
  type Query,
  recognise,
  type StockShape,
  type Verdict,
} from "./verdict";
import { meaningfulWords } from "./words";

const LIMIT = 300;
const NEAREST = 30;
const LONG = Math.log(1.6);

export type Problem = "unreadable" | "blank" | "empty-project";

export class PictureProblem extends Error {
  readonly name = "PictureProblem";
  constructor(readonly problem: Problem) {
    super(problem);
  }
}

export type PictureMatch = Verdict & {
  pale: boolean;
  width: number;
  height: number;
  place: Place | null;
  part: Box | null;
  isCutOff: boolean;
};

export type Near = [id: number, gap: number][];

export type PackedShape = {
  id: number;
  path: string;
  name: string;
  hash: string;
  kind: Kind | null;
  shapes: Uint8Array;
  scene: Uint8Array | null;
};

export type Asked = {
  hash: string;
  name: string;
  drawing: Drawing | null;
  drawParts: (() => Promise<Part[]>) | null;
  drawKnown: () => Promise<KnownDrawing[]>;
};

export function unpackStock(packed: PackedShape[]): StockShape[] {
  return packed.map(({ id, path, hash, kind, name, shapes, scene }) => ({
    id,
    path,
    kind: kind ?? "icon",
    hash,
    words: meaningfulWords(name),
    shapes: unpackShapes(shapes),
    scene: scene ? unpackScene(scene) : null,
  }));
}

export async function answerPicture(stock: StockShape[], given: Asked): Promise<PictureMatch> {
  const { hash, name, drawing } = given;
  const copy = stock.find((s) => s.hash === hash);
  if (!drawing && !copy) throw new PictureProblem("unreadable");
  const shapes = drawing?.shapes.slice(-1) ?? [];
  if (shapes.length === 0 && !copy) throw new PictureProblem("blank");
  const words = meaningfulWords(name);
  const query = drawing ? asked(drawing, words) : { ...NOTHING, words };
  const kind = copy?.kind ?? drawing?.kind ?? "icon";
  const onPlainBackground = (drawing?.shapes.length ?? 0) > 1;
  const known = shapes.length > 0 ? await given.drawKnown() : [];
  const whole = judgeAs(kind, onPlainBackground, { ...query, hash }, stock, known);
  const isOne = whole.kind === "same" || (isSure(whole) && Math.abs(shapes[0]?.aspect ?? 0) < LONG);
  const parts = isOne ? [] : ((await given.drawParts?.().catch(() => [])) ?? []);
  const piece = parts.length > 0 ? judgeParts(parts, stock, known) : null;
  const verdict = piece?.verdict ?? whole;
  const seen = piece?.drawing ?? drawing;
  const { pale = false, width = 0, height = 0 } = seen ?? {};
  const isCutOff = !isSure(verdict) && seen?.kind === "icon" && seen.isCutOff;
  const read = piece?.drawing.shapes.slice(-1) ?? shapes;
  const place = isSure(verdict)
    ? null
    : placeFor({ name, shapes: read, near: verdict.near }, stock, known);
  return { ...verdict, pale, width, height, place, part: piece?.box ?? null, isCutOff };
}

const NOTHING: Query = { hash: "", words: [], shapes: [], scene: null, solid: false };

function asked({ shapes, scene, solid }: Drawing, words: string[] = []): Query {
  return { hash: "", words, shapes: shapes.slice(-1), scene, solid };
}

function judgeParts(parts: Part[], stock: StockShape[], known: KnownDrawing[]) {
  const icons = stock.filter((s) => s.kind === "icon");
  const judged = parts.map((part) => ({
    ...part,
    verdict: judge(asked(part.drawing), icons, known),
  }));
  const gapOf = ({ verdict }: (typeof judged)[number]) => verdict.near[0]?.[1] ?? 9;
  const sure = judged.filter(({ verdict }) => isSure(verdict));
  const [closest] = [...sure].sort((a, b) => gapOf(a) - gapOf(b));
  return closest ?? judged[0] ?? null;
}

type Read = { name: string; shapes: Shape[]; near: Verdict["near"] };

function placeFor({ name, shapes, near }: Read, stock: StockShape[], drawings: KnownDrawing[]) {
  const inColour = (drawn: Shape[]) => drawn.some((shape) => !isPlain(shape));
  const coloured = inColour(shapes);
  const known = new Map(stock.map((s) => [s.id, s]));
  const nearest = near
    .slice(0, NEAREST)
    .flatMap(([id]) => known.get(id) ?? [])
    .filter((s) => inColour(s.shapes) === coloured);
  const idea = recognise(shapes, drawings, NEAR)?.name ?? null;
  const toPath = ({ path }: StockShape) => path;
  return suggestPlace({ name, idea, coloured }, nearest.map(toPath), stock.map(toPath));
}

function judgeAs(
  kind: Kind,
  onPlainBackground: boolean,
  query: Query,
  stock: StockShape[],
  known: KnownDrawing[],
): Verdict {
  const icons = stock.filter((s) => s.kind === "icon");
  const pictures = stock.filter((s) => s.kind === "picture");
  const asIcon = () => judge(query, icons, known);
  const asPicture = () => judgePicture(query, pictures);
  const first = kind === "icon" ? asIcon() : asPicture();
  if (isSure(first) || (kind === "picture" && !onPlainBackground)) return first;
  const second = kind === "icon" ? asPicture() : asIcon();
  return isSure(second) ? second : first;
}

function isSure({ kind }: Verdict): boolean {
  return kind === "same" || kind === "near";
}

export function similarIn(stock: StockShape[], assetId: number): Near | null {
  const own = stock.find((s) => s.id === assetId);
  if (!own) return null;
  const others = stock.filter((s) => s.id !== assetId && s.kind === own.kind);
  if (own.kind === "picture" && own.scene) return toNear(nearestPictures(own.scene, others));
  if (own.kind === "icon" && own.shapes.length > 0) return toNear(nearest(own.shapes, others));
  return null;
}

function toNear(ranked: [StockShape, number][]): Near {
  return ranked.slice(0, LIMIT).map(([s, away]) => [s.id, Number(away.toFixed(4))]);
}
