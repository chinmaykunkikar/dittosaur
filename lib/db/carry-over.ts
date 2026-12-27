import { existsSync, linkSync, renameSync, rmSync } from "node:fs";
import Database from "better-sqlite3";

export function carryOver(from: string, to: string): void {
  if (existsSync(to) || !existsSync(from)) return;
  const copy = `${to}.${process.pid}`;
  try {
    copyIndex(from, copy);
    keepFirst(copy, to);
  } catch (cause) {
    const why = cause instanceof Error ? cause.message : String(cause);
    throw new Error(
      `couldn't bring your projects over from ${from} (${why}). to start without them, move that file away`,
      { cause },
    );
  } finally {
    rmSync(copy, { force: true });
  }
}

function copyIndex(from: string, copy: string): void {
  const old = new Database(from, { readonly: true });
  try {
    old.prepare("VACUUM INTO ?").run(copy);
  } finally {
    old.close();
  }
}

function keepFirst(copy: string, to: string): void {
  try {
    linkSync(copy, to);
  } catch (e) {
    const isTaken = (e as NodeJS.ErrnoException).code === "EEXIST" || existsSync(to);
    if (!isTaken) renameSync(copy, to);
  }
}
