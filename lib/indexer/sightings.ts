import { eq, sql } from "drizzle-orm";
import type { Db } from "../db/client";
import { assets, sightings } from "../db/schema";

const BATCH = 500;

type Reading = { sourceId: number; isFirst: boolean };

export function noteSightings(db: Db, { sourceId, isFirst }: Reading, now = Date.now()): number {
  const present = db
    .select({ path: assets.relPath, hash: assets.contentHash })
    .from(assets)
    .where(eq(assets.sourceId, sourceId))
    .all();
  const seen = db.select().from(sightings).where(eq(sightings.sourceId, sourceId)).all();
  const isHere = new Set(present.map(({ path }) => path));
  const byPath = new Map(seen.map((sighting) => [sighting.path, sighting]));
  const stillHere = new Set(seen.filter(({ path }) => isHere.has(path)).map(({ hash }) => hash));
  const left = new Map(
    seen.filter(({ hash }) => !stillHere.has(hash)).map(({ hash, seenAt }) => [hash, seenAt]),
  );
  const changed = present
    .filter(({ path, hash }) => byPath.get(path)?.hash !== hash)
    .map(({ path, hash }) => {
      const sighting = byPath.get(path);
      const seenAt = sighting?.seenAt ?? left.get(hash) ?? (isFirst ? 0 : now);
      if (!sighting) left.delete(hash);
      return { sourceId, path, hash, seenAt };
    });
  db.transaction((tx) => {
    for (let i = 0; i < changed.length; i += BATCH) {
      tx.insert(sightings)
        .values(changed.slice(i, i + BATCH))
        .onConflictDoUpdate({
          target: [sightings.sourceId, sightings.path],
          set: { hash: sql`excluded.hash` },
        })
        .run();
    }
  });
  return changed.filter(({ seenAt }) => seenAt === now).length;
}
