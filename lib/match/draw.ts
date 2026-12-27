import sharp from "sharp";
import {
  type Drawing,
  inkedSvg,
  PARTS_SIDE,
  type Part,
  partsIn,
  readDrawing,
  SIDE,
} from "./drawing";

const PICTURE_SIDE = 192;
const CLEAR = { r: 0, g: 0, b: 0, alpha: 0 };

export type Drawn = Drawing & { thumb: Buffer };

export async function draw(buf: Buffer, ext: string, pasted = false): Promise<Drawn> {
  const svg = ext === "svg" ? buf.toString("utf8") : null;
  const input = svg === null ? buf : Buffer.from(inkedSvg(svg));
  const { autoOrient } = await sharp(input, { failOn: "none" }).metadata();
  const { width = SIDE, height = SIDE } = autoOrient;
  const longest = Math.max(width, height);
  const density = Math.min(2400, Math.max(72, Math.ceil((72 * PICTURE_SIDE) / longest)));
  const render = (side: number) =>
    sharp(input, { failOn: "none", autoOrient: true, pages: 1, ...(svg ? { density } : {}) })
      .resize(side, side, { fit: "contain", background: CLEAR, fastShrinkOnLoad: false })
      .ensureAlpha()
      .toColourspace("srgb");
  const raw = await render(SIDE).raw().toBuffer();
  const px = new Uint8ClampedArray(raw.buffer, raw.byteOffset, raw.length);
  const drawing = readDrawing(px, { width, height, svg, pasted });
  const thumb = await (drawing.kind === "picture" ? render(PICTURE_SIDE) : render(SIDE))
    .webp({ quality: 82, alphaQuality: 90, effort: 2 })
    .toBuffer();
  return { ...drawing, thumb };
}

export async function drawParts(buf: Buffer): Promise<Part[]> {
  const upright = await sharp(buf, { failOn: "none", autoOrient: true, pages: 1 })
    .toColourspace("srgb")
    .png()
    .toBuffer();
  const { data, info } = await sharp(upright)
    .resize(PARTS_SIDE, PARTS_SIDE, { fit: "inside", withoutEnlargement: true })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width = info.width } = await sharp(upright).metadata();
  const px = new Uint8ClampedArray(data.buffer, data.byteOffset, data.length);
  const boxes = partsIn({ px, width: info.width, height: info.height }, width);
  return Promise.all(
    boxes.map(async (box) => {
      const piece = sharp(upright).extract({ ...box, left: box.x, top: box.y });
      return { box, drawing: await draw(await piece.png().toBuffer(), "png", true) };
    }),
  );
}
