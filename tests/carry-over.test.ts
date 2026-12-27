import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/lib/db/client";
import { listSources } from "@/lib/db/queries/sources";
import { openProject } from "@/lib/projects";

const OPEN_INDEX = Symbol.for("dittosaur.db");

let user: string;

function openIndex() {
  Reflect.deleteProperty(globalThis, OPEN_INDEX);
  return getDb();
}

function usePigmento(project: string, home = join(user, ".pigmento")) {
  vi.stubEnv("DITTOSAUR_HOME", home);
  const { root } = openProject(openIndex(), project);
  const made = new Database(join(home, "dittosaur.db"), { readonly: true });
  made.prepare("VACUUM INTO ?").run(join(home, "pigmento.db"));
  made.close();
  for (const end of ["", "-wal", "-shm"]) rmSync(join(home, `dittosaur.db${end}`), { force: true });
  vi.stubEnv("DITTOSAUR_HOME", undefined);
  return root;
}

beforeEach(() => {
  user = mkdtempSync(join(tmpdir(), "dittosaur-user-"));
  mkdirSync(join(user, "shop"));
  vi.stubEnv("HOME", user);
  vi.stubEnv("USERPROFILE", user);
  vi.stubEnv("DITTOSAUR_HOME", undefined);
  vi.stubEnv("PIGMENTO_HOME", undefined);
});

afterEach(() => {
  Reflect.deleteProperty(globalThis, OPEN_INDEX);
  vi.unstubAllEnvs();
  rmSync(user, { recursive: true, force: true });
});

const roots = () => listSources(openIndex()).map(({ root }) => root);

describe("coming from Pigmento", () => {
  it("copies the index once and leaves the old one where it was", () => {
    const shop = usePigmento(join(user, "shop"));
    expect(roots()).toEqual([shop]);
    expect(existsSync(join(user, ".pigmento/pigmento.db"))).toBe(true);
    expect(readdirSync(join(user, ".dittosaur")).filter((name) => /db\.\d+$/.test(name))).toEqual(
      [],
    );

    mkdirSync(join(user, "blog"));
    const blog = openProject(openIndex(), join(user, "blog")).root;
    expect(roots().sort()).toEqual([blog, shop]);
  });

  it("finds the index in a folder that PIGMENTO_HOME names", () => {
    const elsewhere = join(user, "elsewhere");
    const shop = usePigmento(join(user, "shop"), elsewhere);
    vi.stubEnv("PIGMENTO_HOME", elsewhere);
    expect(roots()).toEqual([shop]);
    expect(existsSync(join(user, ".dittosaur"))).toBe(false);

    vi.stubEnv("PIGMENTO_HOME", undefined);
    expect(roots()).toEqual([]);
    vi.stubEnv("DITTOSAUR_HOME", elsewhere);
    expect(roots()).toEqual([shop]);
  });

  it("starts empty when there was no Pigmento", () => {
    expect(roots()).toEqual([]);
    expect(existsSync(join(user, ".pigmento"))).toBe(false);
  });

  it("says so when the old index can't be read, instead of starting without it", () => {
    mkdirSync(join(user, ".pigmento"));
    writeFileSync(join(user, ".pigmento/pigmento.db"), "not a database".repeat(100));
    expect(() => openIndex()).toThrow(
      /couldn't bring your projects over from .*pigmento\.db \(.*not a database/,
    );
    expect(existsSync(join(user, ".dittosaur/dittosaur.db"))).toBe(false);
  });
});
