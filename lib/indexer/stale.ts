import { eq } from "drizzle-orm";
import type { Config } from "../config/schema";
import type { Db } from "../db/client";
import { assets, type Source } from "../db/schema";
import { scan } from "./scan";

type Stamp = { absPath: string; size: number; mtime: number };

const lastSeen = new Map<number, string>();

const signatureOf = (files: Stamp[]) =>
  files
    .map(({ absPath, size, mtime }) => `${absPath}:${size}:${Math.round(mtime)}`)
    .sort()
    .join("\n");

export function forgetLastLook(sourceId: number): void {
  lastSeen.delete(sourceId);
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
  return signatureOf(known.all()) !== now;
}
