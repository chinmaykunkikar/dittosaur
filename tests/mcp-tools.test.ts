import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ConfigSchema } from "@/lib/config/schema";
import { getSource } from "@/lib/db/queries/sources";
import type { Source } from "@/lib/db/schema";
import { runIndexer } from "@/lib/indexer/run";
import { haveImagesChanged } from "@/lib/indexer/stale";
import { buildServer } from "@/lib/mcp/server";
import { findSimilarAsset } from "@/lib/mcp/tools";
import { createTestDb, seedSource, type TestDb } from "./helpers/test-db";

describe("find_similar_asset — A3 path boundary", () => {
  let t: TestDb;
  let dir: string;
  beforeEach(() => {
    t = createTestDb();
    dir = mkdtempSync(join(tmpdir(), "pika-mcp-"));
  });
  afterEach(() => {
    t.cleanup();
    rmSync(dir, { recursive: true, force: true });
  });

  it("rejects a path outside the source root", async () => {
    const s = seedSource(t.db, dir);
    const r = await findSimilarAsset(t.db, s, { path: "/etc/hosts" });
    expect(r).toMatchObject({ ok: false, code: "invalid_input" });
  });

  it("rejects an unsupported file type in bounds", async () => {
    const s = seedSource(t.db, dir);
    writeFileSync(join(dir, "notes.txt"), "hi");
    const r = await findSimilarAsset(t.db, s, {
      path: join(dir, "notes.txt"),
    });
    expect(r).toMatchObject({ ok: false, code: "unsupported" });
  });

  it("rejects a symlink that escapes the root", async () => {
    const s = seedSource(t.db, dir);
    const link = join(dir, "escape.svg");
    symlinkSync("/etc/hosts", link);
    const r = await findSimilarAsset(t.db, s, { path: link });
    expect(r).toMatchObject({ ok: false, code: "invalid_input" });
  });

  it("reports an in-bounds missing file as not readable", async () => {
    const s = seedSource(t.db, dir);
    const r = await findSimilarAsset(t.db, s, {
      path: join(dir, "ghost.svg"),
    });
    expect(r).toMatchObject({ ok: false, code: "invalid_input" });
  });
});

describe("find_similar_asset — matches", () => {
  const FIXTURES = resolve(import.meta.dirname, "fixtures/svg");

  it("puts the exact copy first and finds the look-alike", async () => {
    const t = createTestDb();
    const dir = mkdtempSync(join(tmpdir(), "pika-mcp-match-"));
    try {
      for (const f of ["house.svg", "house-variant.svg", "bolt.svg"]) {
        copyFileSync(join(FIXTURES, f), join(dir, f));
      }
      const source = seedSource(t.db, dir);
      await runIndexer({
        db: t.db,
        source,
        config: ConfigSchema.parse({ codeRoots: [] }),
        full: true,
        progressWrite: () => {},
      });

      const r = await findSimilarAsset(t.db, source, { path: join(dir, "house.svg") });
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      expect(r.verdict).toBe("same");
      expect(r.matches.slice(0, 2).map((m) => [m.name, m.via])).toEqual([
        ["house.svg", "exact"],
        ["house-variant.svg", "shape"],
      ]);
    } finally {
      t.cleanup();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("find_similar_asset — a file the project doesn't have", () => {
  const drawing = (d: string) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="2"><path d="${d}"/></svg>`;
  const ICONS = {
    log_out: "M4 4h8v16H4M12 12h9M18 9l3 3-3 3",
    arrow_up: "M12 21V3M5 10l7-7 7 7",
    arrow_down: "M12 3v18M5 14l7 7 7-7",
  };

  it("says how to write the closest file and where to save the new one", async () => {
    const t = createTestDb();
    const dir = mkdtempSync(join(tmpdir(), "pika-mcp-new-"));
    const given = mkdtempSync(join(tmpdir(), "pika-mcp-given-"));
    try {
      mkdirSync(join(dir, "src/assets/icons"), { recursive: true });
      for (const [name, d] of Object.entries(ICONS)) {
        writeFileSync(join(dir, `src/assets/icons/${name}.svg`), drawing(d));
      }
      writeFileSync(join(dir, "src/app.vue"), '<img src="~assets/icons/log_out.svg">');
      const source = seedSource(t.db, dir);
      const config = ConfigSchema.parse({ codeRoots: [] });
      await runIndexer({ db: t.db, source, config, full: true, progressWrite: () => {} });

      const path = join(given, "Wide Wave (1).svg");
      writeFileSync(path, drawing("M2 12q5-12 10 0t10 0"));
      const r = await findSimilarAsset(t.db, source, { path });
      expect(r).toMatchObject({
        ok: true,
        verdict: "none",
        say: expect.stringContaining("is a match."),
        ifNew: {
          saveAs: "src/assets/icons/wide_wave.svg",
          writeAs: "~assets/icons/wide_wave.svg",
        },
      });
      const same = join(given, "copy.svg");
      writeFileSync(same, drawing(ICONS.arrow_up));
      const found = await findSimilarAsset(t.db, source, { path: same });
      expect(found).toMatchObject({ verdict: "same", ifNew: null });
      if (found.ok) expect(found.matches[0]?.writeAs).toBe("~assets/icons/arrow_up.svg");
    } finally {
      t.cleanup();
      for (const folder of [dir, given]) rmSync(folder, { recursive: true, force: true });
    }
  });
});

describe("find_similar_asset without a file", () => {
  const FIXTURES = resolve(import.meta.dirname, "fixtures/svg");
  let t: TestDb;
  let dir: string;
  let source: Source;

  beforeAll(async () => {
    t = createTestDb();
    dir = mkdtempSync(join(tmpdir(), "pika-mcp-say-"));
    copyFileSync(join(FIXTURES, "house.svg"), join(dir, "home.svg"));
    copyFileSync(join(FIXTURES, "bolt.svg"), join(dir, "trash.svg"));
    writeFileSync(join(dir, "Nav.tsx"), 'import { Bell } from "lucide-react";\n');
    const { id } = seedSource(t.db, dir);
    const config = ConfigSchema.parse({ codeRoots: [] });
    const seeded = getSource(t.db, id) as Source;
    await runIndexer({ db: t.db, source: seeded, config, full: true, progressWrite: () => {} });
    source = getSource(t.db, id) as Source;
  });
  afterAll(() => {
    t.cleanup();
    rmSync(dir, { recursive: true, force: true });
  });

  it("compares SVG code", async () => {
    const svg = `<div>${readFileSync(join(FIXTURES, "house.svg"), "utf8")}</div>`;
    const r = await findSimilarAsset(t.db, source, { svg });
    expect(r).toMatchObject({ verdict: "same", checked: { icons: 2, pictures: 0 } });
    if (r.ok) expect(r.say).toContain("already has it: home.svg. Use that file.");
  });

  it("finds a file by its name, or by another word for the same thing", async () => {
    const named = await findSimilarAsset(t.db, source, { name: "<HomeIcon />" });
    expect(named).toMatchObject({ verdict: "named", matches: [{ relPath: "home.svg" }] });
    const related = await findSimilarAsset(t.db, source, { name: "delete" });
    expect(related).toMatchObject({ verdict: "related", matches: [{ relPath: "trash.svg" }] });
  });

  it("finds a file by what it is drawn like, whatever its name says", async () => {
    const r = await findSimilarAsset(t.db, source, { name: "lightning" });
    expect(r).toMatchObject({
      verdict: "related",
      matches: [{ relPath: "trash.svg", via: "shape" }],
    });
    if (r.ok) expect(r.say).toContain("going by its shape trash.svg may be one");
  });

  it("says what it could not look at when it finds nothing", async () => {
    const r = await findSimilarAsset(t.db, source, { name: "croissant" });
    expect(r).toMatchObject({ verdict: "none", matches: [], ifNew: null });
    if (r.ok) {
      expect(r.say).toContain("pass it as svg first");
      expect(r.say).toContain("Dittosaur checked 2 icon files and 0 pictures.");
      expect(r.say).toContain("1 code file uses lucide-react. Dittosaur can’t compare those.");
    }
  });

  it("refuses nothing, two questions at once, and text without a drawing", async () => {
    for (const input of [{}, { name: "bell", path: "a.svg" }, { svg: "<div />" }]) {
      expect(await findSimilarAsset(t.db, source, input)).toMatchObject({ code: "invalid_input" });
    }
  });

  it("sees an image that was added, changed or removed since the last reading", async () => {
    const config = ConfigSchema.parse({ codeRoots: [] });
    expect(await haveImagesChanged(t.db, source, config)).toBe(false);
    copyFileSync(join(FIXTURES, "confetti.svg"), join(dir, "party.svg"));
    expect(await haveImagesChanged(t.db, source, config)).toBe(true);
    rmSync(join(dir, "party.svg"));
    expect(await haveImagesChanged(t.db, source, config)).toBe(false);
  });
});

describe("find_similar_asset — a drawing that is near but not a match", () => {
  const BAG =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><g stroke-width="2" fill="none" stroke="#111"><path d="M4 10h40"/><path d="M44 46H4V10l8-8h24l8 8z"/><path d="M34 20c0 5.5-4.5 10-10 10s-10-4.5-10-10"/></g></svg>';

  it("names the files to open first", async () => {
    const t = createTestDb();
    const dir = mkdtempSync(join(tmpdir(), "pika-mcp-near-"));
    try {
      writeFileSync(join(dir, "placeholder.svg"), BAG);
      const source = seedSource(t.db, dir);
      const config = ConfigSchema.parse({ codeRoots: [] });
      await runIndexer({ db: t.db, source, config, full: true, progressWrite: () => {} });
      const r = await findSimilarAsset(t.db, source, { name: "shopping bag" });
      expect(r).toMatchObject({
        verdict: "none",
        matches: [{ relPath: "placeholder.svg", via: "shape" }],
        say: expect.stringContaining("these come closest: placeholder.svg. Open them before"),
      });
      expect(r).not.toHaveProperty("closest");
      const other = await findSimilarAsset(t.db, source, { name: "umbrella" });
      expect(other).toMatchObject({ verdict: "none", matches: [] });
    } finally {
      t.cleanup();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("MCP server", () => {
  it("offers find_similar_asset and find_colour, and nothing that writes", async () => {
    const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
    const client = new Client({ name: "test", version: "0" });
    await Promise.all([buildServer().connect(serverSide), client.connect(clientSide)]);
    const { tools } = await client.listTools();
    expect(tools.map((tool) => tool.name)).toEqual(["find_similar_asset", "find_colour"]);
    expect(tools.every((tool) => tool.annotations?.readOnlyHint)).toBe(true);
    await client.close();
  });
});
