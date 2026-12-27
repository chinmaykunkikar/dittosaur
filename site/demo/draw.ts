import {
  type Drawing,
  inkedSvg,
  PARTS_SIDE,
  type Part,
  partsIn,
  readDrawing,
  SIDE,
} from "@/lib/match/drawing";
import type { Raster } from "@/lib/match/raster";

const OVERSAMPLE = 4;

type Picture = { image: CanvasImageSource; width: number; height: number; svg: string | null };

function pen(width: number, height: number): OffscreenCanvasRenderingContext2D {
  const context = new OffscreenCanvas(width, height).getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("canvas is not available");
  context.imageSmoothingQuality = "high";
  return context;
}

function sizeOf(root: Element): { width: number; height: number } {
  const side = (name: string) => {
    const given = root.getAttribute(name) ?? "";
    return given.endsWith("%") ? 0 : Number.parseFloat(given) || 0;
  };
  const [, , across = 0, down = 0] = (root.getAttribute("viewBox") ?? "")
    .split(/[\s,]+/)
    .map(Number);
  const [width, height] = [side("width"), side("height")];
  const ratio = across && down ? across / down : 1;
  if (width && height) return { width, height };
  if (width) return { width, height: width / ratio };
  if (height) return { width: height * ratio, height };
  return { width: across || SIDE, height: down || SIDE };
}

async function openSvg(file: Blob): Promise<Picture> {
  const svg = await file.text();
  const root = new DOMParser().parseFromString(inkedSvg(svg), "image/svg+xml").documentElement;
  if (root.nodeName !== "svg") throw new Error("not an svg");
  const { width, height } = sizeOf(root);
  const scale = (SIDE * OVERSAMPLE) / Math.max(width, height);
  if (!root.hasAttribute("viewBox")) root.setAttribute("viewBox", `0 0 ${width} ${height}`);
  root.setAttribute("width", String(width * scale));
  root.setAttribute("height", String(height * scale));
  const text = new XMLSerializer().serializeToString(root);
  const url = URL.createObjectURL(new Blob([text], { type: "image/svg+xml" }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return { image, width, height, svg };
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function open(file: Blob, isSvg: boolean): Promise<Picture> {
  if (isSvg) return openSvg(file);
  const image = await createImageBitmap(file);
  return { image, width: image.width, height: image.height, svg: null };
}

function shrink({ px, width, height }: Raster, by: number): Uint8ClampedArray {
  const [across, down] = [width / by, height / by];
  const out = new Uint8ClampedArray(across * down * 4);
  for (let at = 0; at < across * down; at++) {
    const [left, top] = [(at % across) * by, Math.floor(at / across) * by];
    const sum = [0, 0, 0, 0];
    for (let i = 0; i < by * by; i++) {
      const from = ((top + Math.floor(i / by)) * width + left + (i % by)) * 4;
      const alpha = px[from + 3] ?? 0;
      for (let c = 0; c < 3; c++) sum[c] = (sum[c] ?? 0) + (px[from + c] ?? 0) * alpha;
      sum[3] = (sum[3] ?? 0) + alpha;
    }
    const [red = 0, green = 0, blue = 0, alpha = 0] = sum;
    const share = alpha || 1;
    out.set([red / share, green / share, blue / share, alpha / (by * by)], at * 4);
  }
  return out;
}

function squared({ image, width, height }: Picture): Uint8ClampedArray {
  const side = SIDE * OVERSAMPLE;
  const context = pen(side, side);
  const sized = (length: number) =>
    Math.max(1, Math.round((length * SIDE) / Math.max(width, height))) * OVERSAMPLE;
  const start = (length: number) => Math.floor((SIDE - length / OVERSAMPLE) / 2) * OVERSAMPLE;
  const [across, down] = [sized(width), sized(height)];
  context.drawImage(image, start(across), start(down), across, down);
  const { data } = context.getImageData(0, 0, side, side);
  return shrink({ px: data, width: side, height: side }, OVERSAMPLE);
}

const read = (picture: Picture): Drawing =>
  readDrawing(squared(picture), { ...picture, pasted: true });

export async function drawPicture(file: Blob, isSvg: boolean): Promise<Drawing> {
  return read(await open(file, isSvg));
}

export async function drawParts(file: Blob): Promise<Part[]> {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, PARTS_SIDE / Math.max(image.width, image.height));
  const [width, height] = [Math.round(image.width * scale), Math.round(image.height * scale)];
  const context = pen(width, height);
  context.drawImage(image, 0, 0, width, height);
  const { data: px } = context.getImageData(0, 0, width, height);
  return Promise.all(
    partsIn({ px, width, height }, image.width).map(async (box) => {
      const piece = await createImageBitmap(image, box.x, box.y, box.width, box.height);
      return {
        box,
        drawing: read({ image: piece, width: box.width, height: box.height, svg: null }),
      };
    }),
  );
}
