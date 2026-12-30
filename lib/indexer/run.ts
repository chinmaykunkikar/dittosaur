import { readFile, stat } from "node:fs/promises";
import { setTimeout } from "node:timers/promises";
import { and, eq, isNotNull } from "drizzle-orm";
import pLimit from "p-limit";
import type { Config } from "../config/schema";
import type { Db } from "../db/client";
import { dropPalette } from "../db/queries/palettes";
import { type Asset, assets, type NewAsset, pictures, type Source, sources } from "../db/schema";
import { type Drawn, draw } from "../match/draw";
import { FailureLog } from "./attempt";
import { createBuiltPaths } from "./built-paths";
import { categorize } from "./category";
import { deleteMissing } from "./delete";
import { emitStage } from "./events";
import { hashBuffer } from "./hash";
import { followMerges } from "./merges";
import { arrangePictures, nameIcons, savePictures } from "./pictures";
import { Progress } from "./progress";
import { createReach } from "./reach";
import { acquireRun, completeRun, RunActiveError } from "./run-registry";
import { scan } from "./scan";
import { noteSightings } from "./sightings";
import type { ScannedFile } from "./types";
import { bulkUpsert } from "./upsert";
import { codeRootsOf, MOST_UNSURE, scanUsages } from "./usage";
import { rebuildUsages } from "./usage-store";

const PER_FILE_CONCURRENCY = 16;
const LOOK_AGAIN_MS = 150;

export type IndexerOptions = {
  db: Db;
  source: Source;
  config: Config;
  full: boolean;
  // where stage progress prints; defaults to stdout (CLI). The MCP/check paths
  // pass a silent writer so cold-start progress never lands on the JSON-RPC or
  // --json stdout stream.
  progressWrite?: (s: string) => void;
};

// Acquires the cross-process index_runs sentinel synchronously (throws
// RunActiveError) so HTTP routes can 409 before any work starts, then runs
// detached. The CLI awaits the promise; the web routes return 202.
export function startIndexerRun(opts: IndexerOptions): { promise: Promise<void> } {
  const runId = acquireRun(opts.db, opts.source.id);
  return { promise: executeRun(opts, runId) };
}

export async function readWhenFree(opts: IndexerOptions): Promise<void> {
  for (;;) {
    try {
      await startIndexerRun(opts).promise;
      return;
    } catch (err) {
      if (!(err instanceof RunActiveError)) throw err;
      await setTimeout(LOOK_AGAIN_MS);
    }
  }
}

export async function runIndexer(opts: IndexerOptions): Promise<void> {
  await startIndexerRun(opts).promise;
}

async function executeRun(opts: IndexerOptions, runId: number): Promise<void> {
  const { db, source } = opts;
  const sourceId = source.id;
  const runStart = Date.now();
  try {
    await runStages(opts);
    completeRun(db, runId, "done");
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    completeRun(db, runId, "error", message);
    emitStage({ type: "run-error", sourceId, ms: Date.now() - runStart, error: message });
    throw err;
  }
}

async function assertRootExists(root: string): Promise<void> {
  const st = await stat(root).catch(() => null);
  if (!st?.isDirectory()) {
    throw new Error(`source root is missing or not a directory: ${root}`);
  }
}

async function runStages(opts: IndexerOptions): Promise<void> {
  const { db, source, config, full } = opts;
  const progress = new Progress(opts.progressWrite);
  const sourceId = source.id;
  const runStart = Date.now();

  emitStage({ type: "run-start", sourceId, label: source.label });

  // a vanished root must abort, not scan to zero files and prune every row
  await assertRootExists(source.root);

  const scanned = await stage(progress, sourceId, "scan", async () => {
    const files = await scan(source.root, {
      extensions: config.extensions,
      ignore: config.ignore,
    });
    return { result: files, detail: `${files.length} files` };
  });

  const toProcess = await stage(progress, sourceId, "diff", () => {
    const existing = new Map<string, { size: number; mtime: number }>();
    if (!full) {
      const rows = db
        .select({ absPath: assets.absPath, size: assets.size, mtime: assets.mtime })
        .from(assets)
        .innerJoin(pictures, eq(pictures.assetId, assets.id))
        .where(and(eq(assets.sourceId, sourceId), isNotNull(pictures.kind)))
        .all();
      for (const r of rows) existing.set(r.absPath, { size: r.size, mtime: r.mtime });
    }
    const next = scanned.filter((f) => {
      const cur = existing.get(f.absPath);
      if (!cur) return true;
      return cur.size !== f.size || cur.mtime !== Math.round(f.mtime);
    });
    return {
      result: next,
      detail: `${next.length} new/changed, ${scanned.length - next.length} unchanged`,
    };
  });

  const indexed = await stage(progress, sourceId, "draw", async () => {
    const limit = pLimit(PER_FILE_CONCURRENCY);
    const failures = new FailureLog();
    const rows = await Promise.all(
      toProcess.map((f) => limit(() => readImage(sourceId, f, failures))),
    );
    const okRows = rows.filter((r): r is IndexedImage => r !== null);
    const detail =
      failures.size === 0
        ? `${okRows.length} files`
        : `${okRows.length} files, ${failures.summary()}`;
    return { result: okRows, detail, failures: failures.sample() };
  });

  await stage(progress, sourceId, "upsert", () => {
    const n = bulkUpsert(
      db,
      indexed.map((i) => i.asset),
    );
    savePictures(db, sourceId, indexed);
    return { result: n, detail: `${n} rows` };
  });

  await stage(progress, sourceId, "delete-missing", () => {
    const keep = scanned.map((f) => f.absPath);
    const n = deleteMissing(db, sourceId, keep);
    return { result: n, detail: `${n} rows` };
  });

  await stage(progress, sourceId, "name", async () => {
    const n = await nameIcons(db, sourceId);
    return { result: n, detail: `${n} icons` };
  });

  await stage(progress, sourceId, "sightings", () => {
    const n = noteSightings(db, { sourceId, isFirst: source.lastIndexedAt === null });
    return { result: n, detail: `${n} new` };
  });

  await stage(progress, sourceId, "arrange", () => {
    const n = arrangePictures(db, sourceId);
    return { result: n, detail: `${n} pictures` };
  });

  const allAssets: Asset[] = await stage(progress, sourceId, "load", () => {
    const rows = db.select().from(assets).where(eq(assets.sourceId, sourceId)).all();
    return { result: rows, detail: `${rows.length} rows` };
  });

  const reach = await stage(progress, sourceId, "usage-scan", async () => {
    const codeRoots = codeRootsOf(source.root, config);
    const reading = { sourceId, codeRoots, ignore: config.ignore, assets: allAssets };
    const outOfReach = createReach();
    const built = createBuiltPaths();
    const found = await scanUsages({
      ...reading,
      onFile: (file) => {
        outOfReach.read(file);
        built.read(file);
      },
    });
    const named = new Set(found.filter((hit) => !hit.commented).map((hit) => hit.assetId));
    const unnamed = allAssets.filter(({ id }) => !named.has(id));
    const n = rebuildUsages(db, sourceId, [...found, ...built.hitsFor(unnamed, MOST_UNSURE)]);
    await followMerges({ db, root: source.root, ...reading });
    return { result: outOfReach.total(), detail: `${n} hits` };
  });

  dropPalette(db, sourceId);
  db.update(sources)
    .set({ lastIndexedAt: new Date().toISOString(), reach })
    .where(eq(sources.id, sourceId))
    .run();

  const totalMs = Date.now() - runStart;
  progress.done(`(source: ${source.label})`);
  emitStage({ type: "run-end", sourceId, ms: totalMs });
}

export type IndexedImage = { asset: NewAsset; drawing: Drawn | null };

async function readImage(
  sourceId: number,
  file: ScannedFile,
  failures: FailureLog,
): Promise<IndexedImage | null> {
  const buf = await failures.attempt("read", file.relPath, () => readFile(file.absPath));
  if (!buf) return null;
  const hash = await failures.attempt("hash", file.relPath, () => hashBuffer(buf));
  if (!hash) return null;
  const drawing = await failures.attempt("draw", file.relPath, () => draw(buf, file.ext));
  const width = drawing?.width ?? null;
  const height = drawing?.height ?? null;
  const asset = {
    ...file,
    sourceId,
    mtime: Math.round(file.mtime),
    contentHash: hash.content,
    sha1: hash.sha1,
    width,
    height,
    category: categorize(file.ext, width, height),
  };
  return { asset, drawing };
}

type StageOutput<T> = {
  result: T;
  detail: string;
  failures?: { label: string; file: string; reason: string }[];
};

async function stage<T>(
  progress: Progress,
  sourceId: number,
  name: string,
  fn: () => Promise<StageOutput<T>> | StageOutput<T>,
): Promise<T> {
  progress.start(name);
  emitStage({ type: "stage-start", sourceId, stage: name });
  const t0 = Date.now();
  const { result, detail, failures } = await fn();
  const ms = Date.now() - t0;
  progress.end(name, detail);
  emitStage({
    type: "stage-end",
    sourceId,
    stage: name,
    detail,
    ms,
    ...(failures && failures.length > 0 ? { failures } : {}),
  });
  return result;
}
