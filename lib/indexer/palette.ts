import type { Palette } from "../colour/palette";
import { loadOwnConfig } from "../config/load";
import type { Db } from "../db/client";
import { findPalette, savePalette } from "../db/queries/palettes";
import { getSource } from "../db/queries/sources";
import type { Source } from "../db/schema";
import { FailureLog } from "./attempt";
import { readColours } from "./colours";

type LoadConfig = typeof loadOwnConfig;

const reading = new Map<string, Promise<Palette | null>>();

export function paletteOf(
  db: Db,
  source: Source,
  load: LoadConfig = loadOwnConfig,
): Promise<Palette | null> {
  const known = findPalette(db, source.id);
  if (known) return Promise.resolve(known);
  const key = `${source.root} ${source.lastIndexedAt}`;
  const running = reading.get(key);
  if (running) return running;
  const promise = readPalette(db, source, load).finally(() => reading.delete(key));
  reading.set(key, promise);
  return promise;
}

async function readPalette(db: Db, source: Source, load: LoadConfig): Promise<Palette | null> {
  const { id, root, lastIndexedAt } = source;
  const { ignore } = await load(root);
  const palette = await readColours({ root, ignore, failures: new FailureLog() });
  const isCurrent = getSource(db, id)?.lastIndexedAt === lastIndexedAt;
  if (palette && isCurrent) savePalette(db, id, palette);
  return palette;
}
