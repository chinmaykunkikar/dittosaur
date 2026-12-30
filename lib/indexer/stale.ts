import { createHash } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import type { Config } from "../config/schema";
import type { Db } from "../db/client";
import { assets, pictures, type Source } from "../db/schema";
import { lastRunStartedAt } from "./run-registry";
import { scan } from "./scan";
import { listCode } from "./usage";

type Stamp = { absPath: string; size: number; mtime: number };

const lastSeen = new Map<number, string>();
const lastCode = new Map<string, string>();

const signatureOf = (files: Stamp[]) =>
  files
    .map(({ absPath, size, mtime }) => `${absPath}:${size}:${Math.round(mtime)}`)
    .sort()
    .join("\n");

export function forgetLastLook(sourceId: number): void {
  lastSeen.delete(sourceId);
}

function hasUnnamedIcons(db: Db, sourceId: number): boolean {
  const unnamed = db
    .select({ id: pictures.assetId })
    .from(pictures)
    .innerJoin(assets, eq(assets.id, pictures.assetId))
    .where(and(eq(assets.sourceId, sourceId), eq(pictures.kind, "icon"), isNull(pictures.shows)));
  return unnamed.limit(1).get() !== undefined;
}

export async function haveImagesChanged(
  db: Db,
  { id, root }: Source,
  { extensions, ignore }: Config,
): Promise<boolean> {
  const now = signatureOf(await scan(root, { extensions, ignore }));
  const wasSeen = lastSeen.get(id) === now;
  lastSeen.set(id, now);
  if (wasSeen) return false;
  const { absPath, size, mtime } = assets;
  const known = db.select({ absPath, size, mtime }).from(assets).where(eq(assets.sourceId, id));
  return signatureOf(known.all()) !== now || hasUnnamedIcons(db, id);
}

export async function hasCodeChanged(db: Db, { id, root }: Source, config: Config) {
  const now = Date.now();
  const files = await listCode(root, config);
  const paths = files.map(({ path }) => path).sort();
  const names = createHash("sha1").update(paths.join("\n")).digest("hex");
  const before = lastCode.get(root);
  lastCode.set(root, names);
  if (before !== undefined && before !== names) return true;
  const since = lastRunStartedAt(db, id);
  return files.some(({ savedAt }) => savedAt >= since && savedAt <= now);
}

export async function hasCodeChanged(db: Db, { id, root }: Source, config: Config) {
  const now = Date.now();
  const files = await listCode(root, config);
  const paths = files.map(({ path }) => path).sort();
  const names = createHash("sha1").update(paths.join("\n")).digest("hex");
  const before = lastCode.get(root);
  lastCode.set(root, names);
  if (before !== undefined && before !== names) return true;
  const since = lastRunStartedAt(db, id);
  return files.some(({ savedAt }) => savedAt >= since && savedAt <= now);
}
