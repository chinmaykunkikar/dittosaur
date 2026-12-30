import xxhash from "xxhash-wasm";
import {
  answerPicture,
  type Near,
  type PictureMatch,
  PictureProblem,
  similarIn,
  unpackStock,
} from "@/lib/match/answer";
import { extensionOf, isAllowedExt } from "@/lib/match/ext";
import type { KnownDrawing, StockShape } from "@/lib/match/verdict";
import type { Meaning } from "@/lib/search/stock";
import { type DemoShape, demoJson } from "./data";
import { drawParts, drawPicture } from "./draw";
import { readDrawings, readNames } from "./drawings";

const MOST_BYTES = 10 * 1024 * 1024;

let stock: Promise<StockShape[]> | undefined;
let known: Promise<KnownDrawing[]> | undefined;

const bytesOf = (packed: string) => Uint8Array.from(atob(packed), (char) => char.charCodeAt(0));

function demoStock(): Promise<StockShape[]> {
  stock ??= demoJson<DemoShape[]>("shapes").then((shapes) =>
    unpackStock(
      shapes.map(({ shapes: packed, scene, ...image }) => ({
        ...image,
        shapes: bytesOf(packed),
        scene: scene ? bytesOf(scene) : null,
      })),
    ),
  );
  return stock;
}

function drawingsFromWorker(): Promise<KnownDrawing[]> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./drawings.worker.ts", import.meta.url), { type: "module" });
    const settle = (drawings: KnownDrawing[] | null) => {
      worker.terminate();
      if (drawings) resolve(drawings);
      else reject(new Error("the worker could not read the drawings"));
    };
    worker.onmessage = (e: MessageEvent<KnownDrawing[] | null>) => settle(e.data);
    worker.onerror = () => settle(null);
  });
}

export function demoDrawings(): Promise<KnownDrawing[]> {
  known ??= drawingsFromWorker().catch(readDrawings);
  known.catch(() => {
    known = undefined;
  });
  return known;
}

export async function demoMeanings(): Promise<Meaning[]> {
  return (await readNames()).map(({ words, tags, name }) => [words, tags, name]);
}

export async function demoSimilar(id: number): Promise<Near | null> {
  return similarIn(await demoStock(), id);
}

export async function demoMatch(file: File): Promise<PictureMatch> {
  if (file.size === 0) throw new PictureProblem("blank");
  if (file.size > MOST_BYTES) throw new Error("too-big");
  if (!isAllowedExt(file.name)) throw new PictureProblem("unreadable");
  const { h64Raw } = await xxhash();
  const isSvg = extensionOf(file.name) === "svg";
  return answerPicture(await demoStock(), {
    hash: h64Raw(new Uint8Array(await file.arrayBuffer()))
      .toString(16)
      .padStart(16, "0"),
    name: file.name,
    drawing: await drawPicture(file, isSvg).catch(() => null),
    drawParts: isSvg ? null : () => drawParts(file),
    drawKnown: demoDrawings,
  });
}
