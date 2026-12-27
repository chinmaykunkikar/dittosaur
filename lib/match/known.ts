import sharp from "sharp";
import data from "./known.json";
import { type KnownIcon, type KnownNames, readKnownNames, readKnownSheet } from "./known-icons";
import type { KnownDrawing } from "./verdict";

let named: KnownIcon[] | undefined;
let drawn: Promise<KnownDrawing[]> | undefined;

export function knownIcons(): KnownIcon[] {
  named ??= readKnownNames(data.icons as KnownNames);
  return named;
}

export function knownDrawings(): Promise<KnownDrawing[]> {
  drawn ??= readSheet();
  return drawn;
}

async function readSheet() {
  const { side, across, drawings, sheet } = data;
  const { data: px, info } = await sharp(Buffer.from(sheet, "base64"))
    .extractChannel(0)
    .raw()
    .toBuffer({ resolveWithObject: true });
  return readKnownSheet({ side, across, drawings, px, width: info.width }, knownIcons());
}
