import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ConfigSchema } from "@/lib/config/schema";
import { getSource } from "@/lib/db/queries/sources";
import { listStock, listThumbs, listUsages } from "@/lib/db/queries/stock";
import type { Source } from "@/lib/db/schema";
import { deleteMissing } from "@/lib/indexer/delete";
import { runIndexer } from "@/lib/indexer/run";
import { gap, packShapes, unpackShapes } from "@/lib/match/compare";
import { draw } from "@/lib/match/draw";
import { drawable, INK } from "@/lib/match/drawable";
import { matchPicture, similarTo } from "@/lib/match/find";
import { knownDrawings } from "@/lib/match/known";
import { likeness } from "@/lib/match/scene";
import { createTestDb, seedAsset, seedSource, type TestDb } from "./helpers/test-db";

const fixture = (name: string) => resolve(import.meta.dirname, "fixtures/svg", name);
const house = readFileSync(fixture("house.svg"));

let t: TestDb;
let dir: string;
let source: Source;

beforeAll(async () => {
  t = createTestDb();
  dir = mkdtempSync(join(tmpdir(), "pika-match-"));
  for (const name of ["house.svg", "bolt.svg", "confetti.svg"]) {
    copyFileSync(fixture(name), join(dir, name));
  }
  writeFileSync(join(dir, "app.ts"), 'import "./house.svg";\n// import "./bolt.svg";\n');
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

const nameOf = (id: number | null) => listStock(t.db, source.id).find((i) => i.id === id)?.path;

describe("checking a picture against the project", () => {
  it("recognises the same file", async () => {
    const match = await matchPicture(t.db, source, house, "anything.svg");
    expect([match.kind, nameOf(match.lead)]).toEqual(["same", "house.svg"]);
  });

  it.each([
    ["black", false],
    ["#dc2626", true],
    ["#a1a1aa", true],
  ])(
    "compares an icon in %s with a near-black one: recoloured is %s",
    async (colour, recoloured) => {
      const inks = mkdtempSync(join(tmpdir(), "dittosaur-inks-"));
      const drawn = (ink: string) => house.toString().replace("#1f2937", ink);
      writeFileSync(join(inks, "house.svg"), drawn("currentColor"));
      const fresh = getSource(t.db, seedSource(t.db, inks).id) as Source;
      const config = ConfigSchema.parse({ codeRoots: [] });
      await runIndexer({ db: t.db, source: fresh, config, full: true, progressWrite: () => {} });
      const match = await matchPicture(t.db, fresh, Buffer.from(drawn(colour)), ".svg");
      rmSync(inks, { recursive: true, force: true });
      expect([match.kind === "same" || match.kind === "near", match.recoloured]).toEqual([
        true,
        recoloured,
      ]);
    },
  );

  it("recognises the drawing in a screenshot, on a white background at another size", async () => {
    const png = await sharp(house, { density: 300 })
      .resize(180, 180)
      .extend({ top: 20, bottom: 30, left: 40, right: 10, background: "#ffffff" })
      .flatten({ background: "#ffffff" })
      .png()
      .toBuffer();
    const match = await matchPicture(t.db, source, png, ".png");
    expect(["same", "near"]).toContain(match.kind);
    expect(nameOf(match.lead)).toBe("house.svg");
  });

  it("points at a file with the same name when the drawing differs", async () => {
    const other = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M2 11h20v2H2z"/></svg>',
    );
    const match = await matchPicture(t.db, source, other, "bolt.svg");
    expect([match.kind, nameOf(match.lead)]).toEqual(["named", "bolt.svg"]);
  });

  it("doesn't call a file on a solid background recoloured when it is the same picture", async () => {
    const png = await sharp(house, { density: 300 })
      .resize(96, 96)
      .flatten({ background: "#ffcc00" })
      .png()
      .toBuffer();
    writeFileSync(join(dir, "badge.png"), png);
    const config = ConfigSchema.parse({ codeRoots: [] });
    await runIndexer({ db: t.db, source, config, full: false, progressWrite: () => {} });
    const fresh = getSource(t.db, source.id) as Source;
    const match = await matchPicture(t.db, fresh, png, "badge.png");
    expect([match.kind, match.recoloured]).toEqual(["same", false]);
    rmSync(join(dir, "badge.png"));
    await runIndexer({ db: t.db, source, config, full: false, progressWrite: () => {} });
    source = getSource(t.db, source.id) as Source;
  });

  const icon = (side: number) => sharp(house, { density: 600 }).resize(side, side).png().toBuffer();
  const page = (width: number, height: number, background: string) =>
    sharp({ create: { width, height, channels: 3, background } });
  const label = (text: string, colour = "#222") =>
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="190" height="40"><text y="27" font-family="Helvetica, Arial, sans-serif" font-size="20" fill="${colour}">${text}</text></svg>`,
    );
  const check = (png: Buffer) => matchPicture(t.db, source, png, ".png");

  it("reads the icon in a button and leaves its label out", async () => {
    const button = await page(260, 64, "#ffffff")
      .composite([
        { input: await icon(40), left: 12, top: 12 },
        { input: label("Save changes"), left: 64, top: 12 },
      ])
      .png()
      .toBuffer();
    const match = await check(button);
    expect([nameOf(match.lead), match.kind]).toEqual(["house.svg", "same"]);
    expect(match.part?.x).toBeLessThan(20);
    expect((match.part?.x ?? 0) + (match.part?.width ?? 0)).toBeLessThan(64);
  });

  it("reads the icon above its name in a tab bar", async () => {
    const tab = await page(240, 120, "#f4f4f5")
      .composite([
        { input: await icon(56), left: 44, top: 14 },
        { input: label("Settings"), left: 34, top: 76 },
      ])
      .png()
      .toBuffer();
    const match = await check(tab);
    expect([nameOf(match.lead), match.kind]).toEqual(["house.svg", "same"]);
    expect((match.part?.y ?? 0) + (match.part?.height ?? 0)).toBeLessThan(84);
  });

  it("recognises an icon that was copied with no space around it", async () => {
    const trimmed = await sharp(await icon(96))
      .trim()
      .png()
      .toBuffer();
    const { width = 0, height = 0 } = await sharp(trimmed).metadata();
    const tight = await page(width, height, "#ffffff")
      .composite([{ input: trimmed }])
      .png()
      .toBuffer();
    const match = await check(tight);
    expect(nameOf(match.lead)).toBe("house.svg");
    expect(match).toMatchObject({ part: null, isCutOff: false });
  });

  it("says when the picture cuts the icon off", async () => {
    const whole = await sharp(await icon(96))
      .flatten({ background: "#ffffff" })
      .png()
      .toBuffer();
    const half = await sharp(whole)
      .extract({ left: 0, top: 0, width: 40, height: 96 })
      .png()
      .toBuffer();
    expect((await check(half)).isCutOff).toBe(true);
  });

  it("says when a picture is blank or can't be read", async () => {
    const blank = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"></svg>';
    await expect(matchPicture(t.db, source, Buffer.from(blank), ".svg")).rejects.toThrow("blank");
    await expect(matchPicture(t.db, source, Buffer.from("no"), ".png")).rejects.toThrow(
      "unreadable",
    );
  });
});

describe("icons and pictures", () => {
  const scene = (width: number, height: number) =>
    sharp(
      Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600" viewBox="0 0 900 600"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#7db3e8"/><stop offset="1" stop-color="#f3d9b0"/></linearGradient></defs><rect width="900" height="600" fill="url(#s)"/><circle cx="650" cy="150" r="70" fill="#fff3c4"/><path d="M0 460 220 210l160 190 140-120 380 260v60H0z" fill="#4c6a58"/><path d="M0 520 300 420l250 90 350-60v150H0z" fill="#2f4638"/></svg>`,
      ),
    ).resize(width, height, { fit: "cover", position: "left" });

  it("tells a symbol from a photo, whatever size the file is", async () => {
    const symbol =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><path d="M64 96h384v320H64z"/></svg>';
    expect((await draw(Buffer.from(symbol), "svg")).kind).toBe("icon");
    expect((await draw(await scene(900, 600).png().toBuffer(), "png")).kind).toBe("picture");
    const pasted = sharp(house, { density: 600 }).resize(700, 700).flatten({ background: "#fff" });
    expect((await draw(await pasted.png().toBuffer(), "png", true)).kind).toBe("icon");
  });

  it("recognises an icon in a screenshot that isn't square", async () => {
    const shot = await sharp(house, { density: 300 })
      .resize(160, 160)
      .flatten({ background: "#ffffff" })
      .extend({ top: 60, bottom: 70, left: 90, right: 70, background: "#ffffff" })
      .png()
      .toBuffer();
    const match = await matchPicture(t.db, source, shot, ".png");
    expect([match.of, nameOf(match.lead)]).toEqual(["icon", "house.svg"]);
  });

  it("reads a sideways phone photo the right way up", async () => {
    const upright = await draw(await scene(900, 600).png().toBuffer(), "png");
    const photo = await scene(900, 600).jpeg().toBuffer();
    const turned = await sharp(photo).rotate(-90).jpeg().toBuffer();
    const sideways = await sharp(turned).withMetadata({ orientation: 6 }).jpeg().toBuffer();
    const read = await draw(sideways, "jpg");
    expect([read.width, read.height]).toEqual([900, 600]);
    if (!upright.scene || !read.scene) throw new Error("expected two fingerprints");
    expect(likeness(upright.scene, read.scene)).toBeGreaterThan(0.95);
  });

  it("doesn't call a recoloured picture the same picture", async () => {
    const config = ConfigSchema.parse({ codeRoots: [] });
    writeFileSync(join(dir, "hero.png"), await scene(900, 600).png().toBuffer());
    await runIndexer({ db: t.db, source, config, full: false, progressWrite: () => {} });
    const fresh = getSource(t.db, source.id) as Source;
    const recoloured = await scene(900, 600).modulate({ hue: 150 }).png().toBuffer();
    const match = await matchPicture(t.db, fresh, recoloured, ".png");
    expect([match.kind, match.recoloured]).toEqual(["near", true]);
    rmSync(join(dir, "hero.png"));
    await runIndexer({ db: t.db, source, config, full: false, progressWrite: () => {} });
    source = getSource(t.db, source.id) as Source;
  });

  it("finds a photo again after it is cropped, resized and compressed", async () => {
    const config = ConfigSchema.parse({ codeRoots: [] });
    writeFileSync(join(dir, "hero.png"), await scene(900, 600).png().toBuffer());
    await runIndexer({ db: t.db, source, config, full: false, progressWrite: () => {} });
    const fresh = getSource(t.db, source.id) as Source;
    const crop = await scene(420, 560).jpeg({ quality: 50 }).toBuffer();
    const match = await matchPicture(t.db, fresh, crop, ".jpg");
    expect([match.of, match.kind, nameOf(match.lead)]).toEqual(["picture", "near", "hero.png"]);
    expect(similarTo(t.db, fresh, match.lead ?? 0)).toEqual([]);

    const icon = await matchPicture(t.db, fresh, house, ".svg");
    expect(icon.of).toBe("icon");
    expect(icon.near.map(([id]) => nameOf(id))).not.toContain("hero.png");
    rmSync(join(dir, "hero.png"));
    await runIndexer({ db: t.db, source, config, full: false, progressWrite: () => {} });
    source = getSource(t.db, source.id) as Source;
  });
});

describe("reading an image", () => {
  it("draws an SVG that uses CSS variables and a broken namespace", async () => {
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" xmlns:x="ns_sfw;" viewBox="0 0 24 24"><path fill="var(--icon, red)" d="M4 4h16v8H4z"/></svg>';
    const drawing = await draw(Buffer.from(svg), "svg");
    expect(drawing.shapes).toHaveLength(1);
    expect(drawing.pale).toBe(false);
  });

  it("draws an icon that gets its colour from the code", async () => {
    const inkOf = async (svg: string) => (await draw(Buffer.from(svg), "svg")).shapes.length;
    const plus = '<path d="M12 2v20M2 12h20" stroke-linecap="round"/>';
    const filled = '<svg viewBox="0 0 24 24" fill="none"><path d="M4 4h16v8H4z"/></svg>';
    expect(drawable(filled)).toContain(`<svg fill="${INK}"`);
    expect(await inkOf(filled)).toBe(1);
    const stroked = `<svg viewBox="0 0 24 24"><g fill="none">${plus}</g></svg>`;
    expect(drawable(stroked)).toContain(` stroke="${INK}"`);
    expect(await inkOf(stroked)).toBe(1);
  });

  it("leaves an SVG alone when something in it can be seen", () => {
    const xmlns = 'xmlns="http://www.w3.org/2000/svg"';
    for (const svg of [
      `<svg ${xmlns}><path fill="none" d="M0 0h24v24H0z"/><path d="M4 4h16v8H4z"/></svg>`,
      `<svg ${xmlns}><g fill="none"><path d="M0 0h24"/></g><path d="M4 4h16v8H4z"/></svg>`,
      `<svg ${xmlns} fill="none"><path stroke="red" d="M4 4h16"/></svg>`,
      `<svg ${xmlns} fill="none"><style>path{fill:red}</style><path d="M4 4h16v8H4z"/></svg>`,
      `<svg ${xmlns} fill="none"></svg>`,
    ]) {
      expect(drawable(svg)).toBe(svg);
    }
  });

  it("reads an icon that is drawn very faintly", async () => {
    const faint =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path opacity=".1" d="M4 4h16v8H4z"/></svg>';
    expect((await draw(Buffer.from(faint), "svg")).shapes).toHaveLength(1);
  });

  it("doesn't hang on a file made to slow it down", async () => {
    const start = Date.now();
    await draw(
      Buffer.from(`<svg><path fill="var(--a,${" ".repeat(200_000)}"/></svg>`),
      "svg",
    ).catch(() => null);
    for (const part of ["<svg ", "<g ", '<svg fill="none"', "</g>"]) drawable(part.repeat(100_000));
    expect(Date.now() - start).toBeLessThan(1000);
  });

  it("marks a white icon so the page can put it on a dark tile", async () => {
    const white =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="#fff"/></svg>';
    expect((await draw(Buffer.from(white), "svg")).pale).toBe(true);
  });

  it("stops comparing early only when two shapes are too far apart", async () => {
    const known = await knownDrawings();
    const some = known.filter((_, i) => i % 200 === 0);
    const wrong = some.flatMap(({ shapes }) =>
      known.filter((entry) => {
        const whole = gap(shapes, entry.shapes);
        const early = gap(shapes, entry.shapes, 0.3);
        return whole <= 0.3 ? early !== whole : early <= 0.3;
      }),
    );
    expect(wrong).toHaveLength(0);
  });

  it("compares the same after a round trip through the index", async () => {
    const [a, b] = await Promise.all([
      draw(house, "svg"),
      draw(readFileSync(fixture("bolt.svg")), "svg"),
    ]);
    const stored = unpackShapes(packShapes(b.shapes));
    expect(gap(a.shapes, stored)).toBeCloseTo(gap(a.shapes, b.shapes), 2);
  });
});

describe("the stock the page loads", () => {
  it("counts live references only, and has a picture for every image", () => {
    const stock = listStock(t.db, source.id);
    expect(stock.map((i) => [i.path, i.uses])).toEqual([
      ["bolt.svg", 0],
      ["confetti.svg", 0],
      ["house.svg", 1],
    ]);
    expect(listThumbs(t.db, source.id)).toHaveLength(3);
    expect(listUsages(t.db, stock[2]?.id ?? 0)).toEqual([
      { path: "app.ts", line: 1, sure: true, text: 'import "./house.svg";' },
    ]);
  });

  it("counts a reference once when a code folder is inside the project", async () => {
    const config = ConfigSchema.parse({ codeRoots: ["./", "."] });
    await runIndexer({ db: t.db, source, config, full: false, progressWrite: () => {} });
    expect(listStock(t.db, source.id).at(-1)?.uses).toBe(1);
  });

  it("forgets deleted files in a project too big for one query", () => {
    const { id } = seedSource(t.db, "/tmp/pika-huge");
    seedAsset(t.db, id, { name: "gone.svg", absPath: "/tmp/pika-huge/gone.svg" });
    const keep = Array.from({ length: 40_000 }, (_, i) => `/tmp/pika-huge/${i}.svg`);
    expect(deleteMissing(t.db, id, keep)).toBe(1);
  });
});
