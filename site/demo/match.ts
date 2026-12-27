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
import { type KnownNames, readKnownNames, readKnownSheet } from "@/lib/match/known-icons";
import type { KnownDrawing, StockShape } from "@/lib/match/verdict";
import type { Meaning } from "@/lib/search/stock";
import { type DemoShape, demoJson, load } from "./data";
import { drawParts, drawPicture } from "./draw";

type Known = { side: number; across: number; drawings: number[]; icons: KnownNames };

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

async function readDrawings(): Promise<KnownDrawing[]> {
  const [{ side, across, drawings, icons }, sheet] = await Promise.all([
    demoJson<Known>("known"),
    load("/demo/known.png")
      .then((res) => res.blob())
      .then((blob) => createImageBitmap(blob, { colorSpaceConversion: "none" })),
  ]);
  const { width, height } = sheet;
  const context = new OffscreenCanvas(width, height).getContext("2d");
  if (!context) throw new Error("canvas is not available");
  context.drawImage(sheet, 0, 0);
  const { data } = context.getImageData(0, 0, width, height);
  const px = Uint8Array.from({ length: width * height }, (_, i) => data[i * 4] ?? 0);
  return readKnownSheet({ side, across, drawings, px, width }, readKnownNames(icons));
}

export function demoDrawings(): Promise<KnownDrawing[]> {
  known ??= readDrawings();
  known.catch(() => {
    known = undefined;
  });
  return known;
}

export async function demoMeanings(): Promise<Meaning[]> {
  const { icons } = await demoJson<Known>("known");
  return readKnownNames(icons).map(({ words, tags }) => [words, tags]);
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
