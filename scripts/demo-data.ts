import { ConfigSchema } from "@/lib/config/schema";
import { getDb } from "@/lib/db/client";
import { listSources } from "@/lib/db/queries/sources";
import { listPackedShapes, listStock, listThumbs, listUsages } from "@/lib/db/queries/stock";
import { paletteOf } from "@/lib/indexer/palette";
import { runIndexer } from "@/lib/indexer/run";
import known from "@/lib/match/known.json";
import { findSimilarAsset } from "@/lib/mcp/tools";
import { openProject } from "@/lib/projects";
import { listSets } from "@/lib/tidy/sets";
import { packThumbs } from "@/lib/wall/pack-thumbs";
import { PHONE, WIDE } from "@/site/demo/wall";
import { readSamples } from "./demo-samples";
import { drawWall, facesOf } from "./demo-wall";

const config = ConfigSchema.parse({
  extensions: ["svg"],
  ignore: ["**/node_modules/**", "**/dist/**", "**/test/**"],
});

export async function readDemo(root: string, origin: { commit: string; date: string }) {
  const db = getDb();
  const added = openProject(db, root, "Ghost");
  await runIndexer({ db, source: added, config, full: true, progressWrite: () => {} });
  const [source] = listSources(db);
  if (!source) throw new Error("the project was not read");
  const images = listStock(db, source.id);
  const { sheet, side, across, drawings, icons } = known;
  const samples = await readSamples(db, source, images);
  const thumbs = listThumbs(db, source.id);
  const faces = await facesOf(images, new Map(thumbs.map(({ id, thumb }) => [id, thumb])));
  const [star] = samples;
  if (!star) throw new Error("there are no samples");
  return {
    images,
    samples,
    wall: faces.map(({ id }) => id),
    agent: await findSimilarAsset(
      db,
      { ...source, label: "This project" },
      { svg: star.svg, topN: 1 },
    ),
    json: {
      project: { ...origin, source: { ...source, root: "Ghost" }, images },
      sets: listSets(db, source),
      usages: Object.fromEntries(images.map(({ id }) => [id, listUsages(db, id)])),
      palette: await paletteOf(db, source),
      shapes: listPackedShapes(db, source.id).map(({ shapes, scene, ...image }) => ({
        ...image,
        shapes: shapes.toString("base64"),
        scene: scene?.toString("base64") ?? null,
      })),
      known: { side, across, drawings, icons },
    },
    binary: {
      "known.png": Buffer.from(sheet, "base64"),
      "thumbs.bin": packThumbs(thumbs),
      [PHONE.file]: await drawWall(faces, PHONE),
      [WIDE.file]: await drawWall(faces, WIDE),
    },
  };
}
