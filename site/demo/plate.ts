import { inkBox } from "@/lib/match/raster";
import type { Plate } from "./sample";

const PROBE = 256;

const loading = new Map<string, Promise<HTMLImageElement>>();

async function sized(url: string): Promise<string> {
  const drawing = new DOMParser().parseFromString(
    await (await fetch(url)).text(),
    "image/svg+xml",
  ).documentElement;
  const [, , width = "1", height = "1"] = (drawing.getAttribute("viewBox") ?? "").split(/[\s,]+/);
  drawing.setAttribute("width", width);
  drawing.setAttribute("height", height);
  return `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(drawing))}`;
}

async function decoded(url: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

export function pictureAt(url: string): Promise<HTMLImageElement> {
  const hit = loading.get(url);
  if (hit) return hit;
  const picture = decoded(url).then(async (image) =>
    image.naturalWidth > 0 ? image : decoded(await sized(url)),
  );
  loading.set(url, picture);
  picture.catch(() => loading.delete(url));
  return picture;
}

type Pen = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export function drawPlate(pen: Pen, image: HTMLImageElement, plate: Plate, side: number): void {
  const scale = side / plate.side;
  const longest = Math.max(image.naturalWidth, image.naturalHeight);
  const width = (image.naturalWidth / longest) * scale;
  const height = (image.naturalHeight / longest) * scale;
  const left = side / 2 - plate.x * scale;
  const top = side / 2 - plate.y * scale;
  pen.imageSmoothingQuality = "high";
  pen.drawImage(image, left + (scale - width) / 2, top + (scale - height) / 2, width, height);
}

export async function plateOf(url: string): Promise<Plate> {
  const whole = { x: 0.5, y: 0.5, side: 1 };
  const pen = new OffscreenCanvas(PROBE, PROBE).getContext("2d", { willReadFrequently: true });
  if (!pen) return whole;
  drawPlate(pen, await pictureAt(url), whole, PROBE);
  const box = inkBox({
    px: pen.getImageData(0, 0, PROBE, PROBE).data,
    width: PROBE,
    height: PROBE,
  });
  if (!box) return whole;
  return {
    x: (box.x + box.width / 2) / PROBE,
    y: (box.y + box.height / 2) / PROBE,
    side: Math.max(box.width, box.height) / PROBE,
  };
}
