import type { Config } from "../config/schema";
import type { Db } from "../db/client";
import type { Source } from "../db/schema";
import { startIndexerRun } from "./run";
import { isRunActive, RunActiveError } from "./run-registry";
import { forgetLastLook, hasCodeChanged, haveImagesChanged } from "./stale";

type Look = { db: Db; source: Source; config: Config; withCode: boolean };

const failed = new Set<number>();

async function hasChanged({ db, source, config, withCode }: Look): Promise<boolean> {
  if (await haveImagesChanged(db, source, config)) return true;
  if (!withCode) return false;
  const isCodeNew = await hasCodeChanged(db, source, config);
  return isCodeNew || failed.has(source.id);
}

export async function readIfChanged(
  look: Look,
): Promise<ReturnType<typeof startIndexerRun> | null> {
  const { db, source, config } = look;
  if (isRunActive(db, source.id) || !(await hasChanged(look))) return null;
  try {
    const run = startIndexerRun({ db, source, config, full: false });
    failed.delete(source.id);
    run.promise.catch(() => failed.add(source.id));
    return run;
  } catch (err) {
    if (!(err instanceof RunActiveError)) throw err;
    forgetLastLook(source.id);
    return null;
  }
}
