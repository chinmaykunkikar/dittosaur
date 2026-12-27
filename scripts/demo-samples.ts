import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { Code, Croissant, Heart, LayoutGrid, Mail, Star } from "lucide-react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import type { Db } from "@/lib/db/client";
import { listUsages, type StockImage } from "@/lib/db/queries/stock";
import type { Source } from "@/lib/db/schema";
import { inkedSvg } from "@/lib/match/drawing";
import { matchPicture } from "@/lib/match/find";
import { inkBox } from "@/lib/match/raster";
import type { Sample } from "@/site/demo/sample";

const PROBE = 1024;

const PICKED = [
  { name: "Star", icon: Star },
  { name: "Heart", icon: Heart },
  { name: "Code", icon: Code },
  { name: "Grid", icon: LayoutGrid },
  { name: "Envelope", icon: Mail },
  { name: "Croissant", icon: Croissant },
];

async function plateOf(svg: string) {
  const { data } = await sharp(Buffer.from(inkedSvg(svg)), {
    density: 2400,
    limitInputPixels: false,
  })
    .resize(PROBE, PROBE, { fit: "contain", background: "#0000" })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const box = inkBox({ px: new Uint8ClampedArray(data), width: PROBE, height: PROBE });
  if (!box) throw new Error("a sample is blank");
  return {
    x: (box.x + box.width / 2) / PROBE,
    y: (box.y + box.height / 2) / PROBE,
    side: Math.max(box.width, box.height) / PROBE,
  };
}

export async function readSamples(db: Db, source: Source, images: StockImage[]): Promise<Sample[]> {
  return Promise.all(
    PICKED.map(async ({ name, icon }): Promise<Sample> => {
      const svg = renderToStaticMarkup(createElement(icon));
      const match = await matchPicture(db, source, Buffer.from(svg), `${name}.svg`);
      const found = images.find(({ id }) => id === match.lead) ?? null;
      const theirs = found && (await readFile(join(source.root, found.path), "utf8"));
      return {
        name,
        svg,
        plate: await plateOf(svg),
        match: { ...match, near: match.near.slice(0, 6) },
        found,
        foundPlate: theirs ? await plateOf(theirs) : null,
        usages: found ? listUsages(db, found.id) : [],
      };
    }),
  );
}
