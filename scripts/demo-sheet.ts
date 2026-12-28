import sharp from "sharp";
import type { StockImage } from "@/lib/db/queries/stock";
import { type Cells, cellOf, SHEET, sheetSize } from "@/site/stage/sheet";

const INK = { r: 30, g: 32, b: 35 };
const LIGHT = 0.72;
const FEWEST_LIGHT = 0.04;

type Face = { id: number; pale: boolean; px: Buffer };
type Pixel = { red: number; green: number; blue: number; alpha: number };

function pixelsOf(px: Buffer): Pixel[] {
  return Array.from({ length: px.length / 4 }, (_, i) => ({
    red: px[i * 4] ?? 0,
    green: px[i * 4 + 1] ?? 0,
    blue: px[i * 4 + 2] ?? 0,
    alpha: px[i * 4 + 3] ?? 0,
  }));
}

const lightOf = ({ red, green, blue }: Pixel) => (red * 0.3 + green * 0.59 + blue * 0.11) / 255;

async function faceOf({ id, pale }: StockImage, thumb: Buffer): Promise<Face> {
  const px = await sharp(thumb)
    .resize(SHEET.face, SHEET.face, { fit: "contain", background: "#0000" })
    .ensureAlpha()
    .raw()
    .toBuffer();
  return { id, pale, px };
}

function losesItsShape({ px, pale }: Face): boolean {
  if (pale) return false;
  const inked = pixelsOf(px).filter(({ alpha }) => alpha > 200);
  const light = inked.filter((pixel) => lightOf(pixel) > LIGHT);
  const share = light.length / Math.max(1, inked.length);
  return share > FEWEST_LIGHT && share < 1 - FEWEST_LIGHT;
}

const inInk = (alphas: number[]) =>
  Buffer.from(alphas.flatMap((alpha) => [INK.r, INK.g, INK.b, Math.min(255, Math.round(alpha))]));

function shadesOf(px: Buffer): number[] {
  const shades = pixelsOf(px).map((pixel) => pixel.alpha * (1 - lightOf(pixel) * 0.9));
  const inked = shades.filter((shade) => shade > 12).toSorted((a, b) => b - a);
  const strong = inked[Math.floor(inked.length * 0.3)] ?? 255;
  return shades.map((shade) => (shade * 255) / strong);
}

export async function facesOf(images: StockImage[], thumbs: Map<number, Buffer>): Promise<Face[]> {
  const faces = await Promise.all(
    images
      .filter(({ kind }) => kind === "icon")
      .toSorted((a, b) => a.id - b.id)
      .flatMap((image) => {
        const thumb = thumbs.get(image.id);
        return thumb ? [faceOf(image, thumb)] : [];
      }),
  );
  return faces.filter(({ px }) => pixelsOf(px).some(({ alpha }) => alpha > 0));
}

export function cellsOf(faces: Face[]): Cells {
  return {
    ids: faces.map(({ id }) => id),
    shaded: faces.filter(losesItsShape).map(({ id }) => id),
  };
}

export async function drawSheet(faces: Face[]): Promise<Buffer> {
  const drawn = [
    ...faces.map(({ px, pale }) => (pale ? inInk(pixelsOf(px).map(({ alpha }) => alpha)) : px)),
    ...faces.filter(losesItsShape).map(({ px }) => inInk(shadesOf(px))),
  ];
  const inset = (SHEET.tile - SHEET.face) / 2;
  const { width, height } = sheetSize(cellsOf(faces));
  return sharp({ create: { width, height, channels: 4, background: "#0000" } })
    .composite(
      drawn.map((input, place) => ({
        input,
        raw: { width: SHEET.face, height: SHEET.face, channels: 4 as const },
        left: cellOf(place).x + inset,
        top: cellOf(place).y + inset,
      })),
    )
    .webp({ quality: 60, alphaQuality: 60, effort: 6 })
    .toBuffer();
}
