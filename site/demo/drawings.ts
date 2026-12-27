import {
  type KnownIcon,
  type KnownNames,
  readKnownNames,
  readKnownSheet,
} from "@/lib/match/known-icons";
import type { KnownDrawing } from "@/lib/match/verdict";
import { demoJson, load } from "./data";

type Known = { side: number; across: number; drawings: number[]; icons: KnownNames };

export async function readNames(): Promise<KnownIcon[]> {
  return readKnownNames((await demoJson<Known>("known")).icons);
}

export async function readDrawings(): Promise<KnownDrawing[]> {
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
