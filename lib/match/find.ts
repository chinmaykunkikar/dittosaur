import { basename } from "node:path";
import type { Db } from "@/lib/db/client";
import { listPackedShapes, listStock, projectWay } from "@/lib/db/queries/stock";
import type { Source } from "@/lib/db/schema";
import { hashBuffer } from "@/lib/indexer/hash";
import {
  answerPicture,
  type Near,
  type PictureMatch,
  PictureProblem,
  similarIn,
  unpackStock,
} from "./answer";
import { draw, drawParts } from "./draw";
import { extensionOf } from "./ext";
import type { Kind } from "./kind";
import { knownDrawings } from "./known";
import type { Place } from "./place";
import { nearest, type StockShape, type VerdictKind, WORTH_A_LOOK } from "./verdict";
import type { Spell } from "./ways";
import { sameWords } from "./words";

export { type Near, type PictureMatch, PictureProblem, type Problem } from "./answer";

export const MAX_MATCH_BYTES = 10 * 1024 * 1024;
const MOST_TO_OPEN = 5;

const loaded = new Map<number, { indexedAt: string | null; stock: StockShape[] }>();

function stockShapes(db: Db, source: Source): StockShape[] {
  const hit = loaded.get(source.id);
  if (hit && source.lastIndexedAt && hit.indexedAt === source.lastIndexedAt) return hit.stock;
  const stock = unpackStock(listPackedShapes(db, source.id));
  loaded.set(source.id, { indexedAt: source.lastIndexedAt, stock });
  return stock;
}

export async function matchPicture(
  db: Db,
  source: Source,
  buf: Buffer,
  name: string,
): Promise<PictureMatch> {
  const stock = stockShapes(db, source);
  if (stock.length === 0) throw new PictureProblem("empty-project");
  const { content: hash } = await hashBuffer(buf);
  const ext = extensionOf(name);
  return answerPicture(stock, {
    hash,
    name,
    drawing: await draw(buf, ext, true).catch(() => null),
    drawParts: ext === "svg" ? null : () => drawParts(buf),
    drawKnown: knownDrawings,
  });
}

export function similarTo(db: Db, source: Source, assetId: number): Near | null {
  return similarIn(stockShapes(db, source), assetId);
}

export async function closestToName(db: Db, source: Source, words: string[]): Promise<string[]> {
  const drawings = (await knownDrawings()).filter(({ icon }) => sameWords(icon.words, words));
  const shapes = drawings.flatMap((drawing) => drawing.shapes);
  const icons = stockShapes(db, source).filter(({ kind }) => kind === "icon");
  return nearest(shapes, icons)
    .filter(([, away]) => away <= WORTH_A_LOOK)
    .slice(0, MOST_TO_OPEN)
    .map(([{ path }]) => path);
}

function closestTo({ kind, of, near }: PictureMatch, pathOf: (id: number) => string | undefined) {
  if (kind !== "none" || of !== "icon") return [];
  return near
    .filter(([, away]) => away <= WORTH_A_LOOK)
    .slice(0, MOST_TO_OPEN)
    .flatMap(([id]) => pathOf(id) ?? []);
}

export type RankedImage = {
  relPath: string;
  writeAs: string | null;
  name: string;
  via: "exact" | "shape" | "picture" | "name";
  usageCount: number;
  maybeUsageCount: number;
};

export type NewFile = { saveAs: string; writeAs: string | null } | { folder: string };

export async function rankMatches(
  db: Db,
  source: Source,
  buf: Buffer,
  name: string,
  topN: number,
): Promise<{
  verdict: VerdictKind;
  matches: RankedImage[];
  closest: string[];
  ifNew: NewFile | null;
}> {
  const found = await matchPicture(db, source, buf, name);
  const { content } = await hashBuffer(buf);
  const images = new Map(listStock(db, source.id).map((image) => [image.id, image]));
  const byName = found.kind === "named" || found.kind === "drawn" ? found.lead : null;
  const order = [found.lead, ...found.near.map(([id]) => id)].filter(
    (id): id is number => id !== null,
  );
  const matches = [...new Set(order)].flatMap((id): RankedImage[] => {
    const image = images.get(id);
    if (!image) return [];
    const exact = image.hash === content;
    return [
      {
        relPath: image.path,
        writeAs: image.written,
        name: basename(image.path),
        via: viaOf(exact, id === byName, found.of),
        usageCount: image.uses,
        maybeUsageCount: image.maybe,
      },
    ];
  });
  const isAbsent = found.kind === "none" && found.place;
  const ifNew = isAbsent ? newFile(isAbsent, projectWay(db, source.id)) : null;
  const closest = closestTo(found, (id) => images.get(id)?.path);
  return { verdict: found.kind, matches: matches.slice(0, topN), closest, ifNew };
}

function newFile({ path, named }: Place, spell: Spell): NewFile {
  return named ? { saveAs: path, writeAs: spell(path) } : { folder: path };
}

function viaOf(exact: boolean, byName: boolean, kind: Kind): RankedImage["via"] {
  if (exact) return "exact";
  if (byName) return "name";
  return kind === "icon" ? "shape" : "picture";
}
