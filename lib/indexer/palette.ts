import type { Palette } from "../colour/palette";
import { loadConfig } from "../config/load";
import type { Db } from "../db/client";
import { findPalette, savePalette } from "../db/queries/palettes";
import { getSource } from "../db/queries/sources";
import type { Source } from "../db/schema";
import { FailureLog } from "./attempt";
import { readColours } from "./colours";

const reading = new Map<string, Promise<Palette | null>>();

export function paletteOf(db: Db, source: Source): Promise<Palette | null> {
  const known = findPalette(db, source.id);
  if (known) return Promise.resolve(known);
  const key = `${source.root} ${source.lastIndexedAt}`;
  const running = reading.get(key);
  if (running) return running;
  const promise = readPalette(db, source).finally(() => reading.delete(key));
  reading.set(key, promise);
  return promise;
}

async function readPalette(db: Db, { id, root, lastIndexedAt }: Source): Promise<Palette | null> {
  const { ignore } = await loadConfig(root);
  const palette = await readColours({ root, ignore, failures: new FailureLog() });
  const isCurrent = getSource(db, id)?.lastIndexedAt === lastIndexedAt;
  if (palette && isCurrent) savePalette(db, id, palette);
  return palette;
}
