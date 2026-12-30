import type { Config } from "../config/schema";
import type { Db } from "../db/client";
import type { Source } from "../db/schema";
import { startIndexerRun } from "./run";
import { isRunActive, lastRunStartedAt, RunActiveError } from "./run-registry";
import { forgetLastLook, haveImagesChanged } from "./stale";
import { wasCodeSavedSince } from "./usage";

type Look = { db: Db; source: Source; config: Config; withCode: boolean };

export async function readIfChanged({
  db,
  source,
  config,
  withCode,
}: Look): Promise<ReturnType<typeof startIndexerRun> | null> {
  if (isRunActive(db, source.id)) return null;
  const hasChanged =
    (await haveImagesChanged(db, source, config)) ||
    (withCode && (await wasCodeSavedSince(lastRunStartedAt(db, source.id), source.root, config)));
  if (!hasChanged) return null;
  try {
    return startIndexerRun({ db, source, config, full: false });
  } catch (err) {
    if (!(err instanceof RunActiveError)) throw err;
    forgetLastLook(source.id);
    return null;
  }
}
