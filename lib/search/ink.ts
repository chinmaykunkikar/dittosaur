import { withoutBackground } from "@/lib/match/raster";

const PROBE = 256;
export const INK_SIDE = 512;

export type Ink = Uint8Array;

type Sheet = { image: CanvasImageSource; width: number; height: number; isBare: boolean };

const measured = new Map<string, Promise<Ink>>();

export function inkOf(url: string, pale: boolean, isPasted = false): Promise<Ink> {
  const hit = measured.get(url);
  if (hit) return hit;
  const ink = loadImage(url).then((image) => measure(isPasted ? bareSheet(image) : image, pale));
  measured.set(url, ink);
  ink.catch(() => measured.delete(url));
  return ink;
}

async function loadImage(url: string): Promise<Sheet> {
  const image = new Image();
  image.src = url;
  await image.decode();
  return { image, width: image.naturalWidth, height: image.naturalHeight, isBare: false };
}

function pen(width: number, height = width): OffscreenCanvasRenderingContext2D {
  const context = new OffscreenCanvas(width, height).getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("canvas is not available");
  return context;
}

function bareSheet(sheet: Sheet): Sheet {
  const scale = Math.min(1, INK_SIDE / Math.max(sheet.width, sheet.height));
  const width = Math.max(1, Math.round(sheet.width * scale));
  const height = Math.max(1, Math.round(sheet.height * scale));
  const context = pen(width, height);
  context.drawImage(sheet.image, 0, 0, width, height);
  const { data } = context.getImageData(0, 0, width, height);
  const bare = withoutBackground({ px: data, width, height }, true);
  if (!bare) return sheet;
  context.putImageData(new ImageData(new Uint8ClampedArray(bare.px), width, height), 0, 0);
  return { image: context.canvas, width, height, isBare: true };
}

function inkedBox({ image, width, height }: Sheet) {
  const probe = pen(PROBE);
  const scale = PROBE / Math.max(width, height);
  probe.drawImage(image, 0, 0, width * scale, height * scale);
  const { data } = probe.getImageData(0, 0, PROBE, PROBE);
  let [left, top, right, bottom] = [PROBE, PROBE, 0, 0];
  for (let i = 0; i < PROBE * PROBE; i++) {
    if ((data[i * 4 + 3] ?? 0) <= 40) continue;
    const [x, y] = [i % PROBE, Math.floor(i / PROBE)];
    left = Math.min(left, x);
    right = Math.max(right, x + 1);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y + 1);
  }
  if (right <= left) [left, top, right, bottom] = [0, 0, PROBE, PROBE];
  return {
    x: (left + right) / 2 / scale,
    y: (top + bottom) / 2 / scale,
    side: Math.max(right - left, bottom - top) / scale,
  };
}

function measure(sheet: Sheet, pale: boolean): Ink {
  const box = inkedBox(sheet);
  const plate = pen(INK_SIDE);
  const scale = (INK_SIDE - 8) / box.side;
  const middle = INK_SIDE / 2;
  plate.imageSmoothingQuality = "high";
  plate.drawImage(
    sheet.image,
    middle - box.x * scale,
    middle - box.y * scale,
    sheet.width * scale,
    sheet.height * scale,
  );
  const { data } = plate.getImageData(0, 0, INK_SIDE, INK_SIDE);
  const strengthAt = (at: number) => {
    if (sheet.isBare) return 1;
    const light =
      ((data[at] ?? 0) * 0.3 + (data[at + 1] ?? 0) * 0.59 + (data[at + 2] ?? 0) * 0.11) / 255;
    return pale ? light : 1 - light * 0.9;
  };
  const mask = new Uint8Array(INK_SIDE * INK_SIDE);
  for (let i = 0; i < mask.length; i++) mask[i] = (data[i * 4 + 3] ?? 0) * strengthAt(i * 4);
  return strengthened(mask);
}

function strengthened(mask: Uint8Array): Ink {
  const counts = new Uint32Array(256);
  let inked = 0;
  for (const value of mask) {
    if (value <= 12) continue;
    counts[value] = (counts[value] ?? 0) + 1;
    inked++;
  }
  let strong = 255;
  let seen = counts[strong] ?? 0;
  while (strong > 40 && seen < inked * 0.3) {
    strong--;
    seen += counts[strong] ?? 0;
  }
  return mask.map((value) => Math.min(255, (value * 255) / strong));
}

export function printInk(canvas: HTMLCanvasElement, ink: Ink, colour: string): void {
  const context = canvas.getContext("2d");
  if (!context) return;
  const [red, green, blue] = [1, 3, 5].map((at) => Number.parseInt(colour.slice(at, at + 2), 16));
  const image = context.createImageData(INK_SIDE, INK_SIDE);
  for (let i = 0; i < ink.length; i++) {
    image.data[i * 4] = red ?? 0;
    image.data[i * 4 + 1] = green ?? 0;
    image.data[i * 4 + 2] = blue ?? 0;
    image.data[i * 4 + 3] = ink[i] ?? 0;
  }
  context.putImageData(image, 0, 0);
}
