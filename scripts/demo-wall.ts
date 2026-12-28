import sharp, { type OverlayOptions } from "sharp";
import type { StockImage } from "@/lib/db/queries/stock";
import { type Sheet, sizeOf } from "@/site/demo/wall";

const FACE = 0.7;
const PALE_FACE = 0.84;
const INK = "#1e2023";

type Face = { id: number; pale: boolean; thumb: Buffer };

async function isVisible({ thumb }: Face): Promise<boolean> {
  const { channels } = await sharp(thumb).ensureAlpha().stats();
  return (channels[3]?.max ?? 0) > 0;
}

export async function facesOf(images: StockImage[], thumbs: Map<number, Buffer>): Promise<Face[]> {
  const faces = images
    .filter(({ kind }) => kind === "icon")
    .toSorted((a, b) => a.id - b.id)
    .flatMap(({ id, pale }) => {
      const thumb = thumbs.get(id);
      return thumb ? [{ id, pale, thumb }] : [];
    });
  const visible = await Promise.all(faces.map(isVisible));
  return faces.filter((_, n) => visible[n]);
}

async function drawFace({ thumb, pale }: Face, side: number): Promise<Buffer> {
  const inner = pale ? Math.round(side * PALE_FACE) : side;
  const icon = await sharp(thumb).resize(inner, inner, { fit: "contain" }).png().toBuffer();
  if (!pale) return icon;
  return sharp({ create: { width: side, height: side, channels: 4, background: INK } })
    .composite([{ input: icon }])
    .png()
    .toBuffer();
}

export async function drawWall(faces: Face[], sheet: Sheet): Promise<Buffer> {
  const { columns, tile } = sheet;
  const side = Math.round(tile * FACE);
  const inset = Math.round((tile - side) / 2);
  const placed = await Promise.all(
    faces.map(
      async (face, n): Promise<OverlayOptions> => ({
        input: await drawFace(face, side),
        left: (n % columns) * tile + inset,
        top: Math.floor(n / columns) * tile + inset,
      }),
    ),
  );
  const { width, height } = sizeOf(sheet, faces.length);
  return sharp({ create: { width, height, channels: 4, background: "#ffffff" } })
    .composite(placed)
    .webp({ quality: 55, effort: 6 })
    .toBuffer();
}
