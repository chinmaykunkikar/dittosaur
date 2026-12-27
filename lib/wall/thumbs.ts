const ACROSS = 40;
const DOWN = 40;
const FULL_SIDE = 96;
const SMALL_SIDE = 64;
const MANY_IMAGES = 4000;

export type Pen = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

type Stamp = (pen: Pen, id: number, x: number, y: number, size: number) => void;

export type Thumbs = {
  blobs: Map<number, Blob>;
  stamp: Stamp;
  smallStamp: () => Stamp;
};

function halfOf(sheet: OffscreenCanvas): OffscreenCanvas {
  const half = new OffscreenCanvas(sheet.width / 2, sheet.height / 2);
  const pen = half.getContext("2d");
  if (pen) {
    pen.imageSmoothingQuality = "high";
    pen.drawImage(sheet, 0, 0, half.width, half.height);
  }
  return half;
}

function unpack(pack: ArrayBuffer): Map<number, Blob> {
  const view = new DataView(pack);
  const out = new Map<number, Blob>();
  let at = 0;
  while (at < pack.byteLength) {
    const id = view.getUint32(at, true);
    const length = view.getUint32(at + 4, true);
    out.set(id, new Blob([new Uint8Array(pack, at + 8, length)], { type: "image/webp" }));
    at += 8 + length;
  }
  return out;
}

export async function readThumbs(pack: ArrayBuffer): Promise<Thumbs> {
  const blobs = unpack(pack);
  const side = blobs.size > MANY_IMAGES ? SMALL_SIDE : FULL_SIDE;
  const perSheet = ACROSS * DOWN;
  const sheets = Array.from({ length: Math.ceil(blobs.size / perSheet) }, (_, n) => {
    const rows = Math.min(DOWN, Math.ceil((blobs.size - n * perSheet) / ACROSS));
    return new OffscreenCanvas(ACROSS * side, rows * side);
  });
  const spots = new Map<number, { sheet: number; x: number; y: number }>();

  await Promise.all(
    [...blobs].map(async ([id, blob], n) => {
      const sheet = Math.floor(n / perSheet);
      const pen = sheets[sheet]?.getContext("2d");
      const bitmap = await createImageBitmap(blob, {
        resizeWidth: side,
        resizeHeight: side,
        resizeQuality: "high",
      }).catch(() => null);
      if (!pen || !bitmap) return;
      const spot = n % perSheet;
      const x = (spot % ACROSS) * side;
      const y = Math.floor(spot / ACROSS) * side;
      pen.drawImage(bitmap, x, y);
      bitmap.close();
      spots.set(id, { sheet, x, y });
    }),
  );

  const stampFrom =
    (drawn: OffscreenCanvas[], scale: number): Stamp =>
    (pen, id, x, y, size) => {
      const spot = spots.get(id);
      const sheet = spot && drawn[spot.sheet];
      if (!sheet) return;
      const from = [spot.x * scale + 0.5, spot.y * scale + 0.5] as const;
      const inner = side * scale - 1;
      pen.drawImage(sheet, ...from, inner, inner, x - size / 2, y - size / 2, size, size);
    };

  return {
    blobs,
    stamp: stampFrom(sheets, 1),
    smallStamp: () => stampFrom(sheets.map(halfOf), 0.5),
  };
}
