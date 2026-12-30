import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  renameSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ConfigSchema } from "@/lib/config/schema";
import { listStock } from "@/lib/db/queries/stock";
import type { Source } from "@/lib/db/schema";
import { readIfChanged } from "@/lib/indexer/refresh";
import { runIndexer } from "@/lib/indexer/run";
import { acquireRun, completeRun } from "@/lib/indexer/run-registry";
import { createTestDb, seedSource, type TestDb } from "./helpers/test-db";

const FIXTURES = resolve(import.meta.dirname, "fixtures/svg");
const config = ConfigSchema.parse({});

let t: TestDb;
let dir: string;
let source: Source;

const add = (from: string, to = from) => copyFileSync(join(FIXTURES, from), join(dir, to));
const read = () =>
  runIndexer({ db: t.db, source, config, full: false, progressWrite: () => undefined });
const newSince = (moment: number) =>
  listStock(t.db, source.id)
    .filter(({ seenAt }) => seenAt > moment)
    .map(({ path }) => path);

beforeEach(async () => {
  t = createTestDb();
  dir = mkdtempSync(join(tmpdir(), "dittosaur-new-"));
  source = seedSource(t.db, dir);
  add("confetti.svg");
  await read();
});

afterEach(() => {
  t.cleanup();
  rmSync(dir, { recursive: true, force: true });
});

async function afterwards(): Promise<number> {
  const moment = Date.now();
  await new Promise((done) => setTimeout(done, 5));
  return moment;
}

describe("when an image was first seen", () => {
  it("counts an added file and a copy, but not a file that moved", async () => {
    const moment = await afterwards();
    mkdirSync(join(dir, "party"));
    renameSync(join(dir, "confetti.svg"), join(dir, "party/confetti.svg"));
    await read();
    expect(newSince(moment)).toEqual([]);
    add("confetti.svg", "again.svg");
    await read();
    expect(newSince(moment)).toEqual(["again.svg"]);
  });

  it("doesn't call a file new again after a visit to another branch", async () => {
    rmSync(join(dir, "confetti.svg"));
    await read();
    const moment = await afterwards();
    add("confetti.svg");
    await read();
    expect(newSince(moment)).toEqual([]);
  });

  it("doesn't call an edited file new", async () => {
    const moment = await afterwards();
    writeFileSync(join(dir, "confetti.svg"), '<svg viewBox="0 0 9 9"><path d="M0 0h9v9z"/></svg>');
    await read();
    expect(newSince(moment)).toEqual([]);
  });
});

describe("reading a project again while its page is open", () => {
  const look = async (withCode: boolean) => {
    const run = await readIfChanged({ db: t.db, source, config, withCode });
    await run?.promise;
    return run !== null;
  };
  const longAgo = new Date(Date.now() - 60_000);
  const saveCode = (savedAt: Date) => {
    const file = join(dir, "app.tsx");
    writeFileSync(file, 'import party from "./confetti.svg";');
    utimesSync(file, savedAt, savedAt);
  };

  it("reads only when an image was added, and once", async () => {
    expect(await look(false)).toBe(false);
    add("confetti.svg", "party.svg");
    expect(await look(false)).toBe(true);
    expect(await look(false)).toBe(false);
  });

  it("finds a new use, but only when it is asked to look at the code", async () => {
    saveCode(new Date());
    expect(await look(false)).toBe(false);
    expect(await look(true)).toBe(true);
    expect(listStock(t.db, source.id)[0]?.uses).toBe(1);
  });

  it("leaves alone code that was saved before the last reading, or in the future", async () => {
    for (const savedAt of [longAgo, new Date(Date.now() + 60_000)]) {
      saveCode(savedAt);
      expect(await look(true)).toBe(false);
    }
  });

  it("comes back to a file that was added while something else was reading", async () => {
    const other = acquireRun(t.db, source.id);
    add("confetti.svg", "party.svg");
    expect(await look(false)).toBe(false);
    completeRun(t.db, other, "error");
    expect(await look(false)).toBe(true);
  });
});
