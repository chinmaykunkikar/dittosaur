import { posix } from "node:path";
import { describe, expect, it } from "vitest";
import { createBuiltPaths } from "@/lib/indexer/built-paths";

const IMAGES = [
  "public/images/flags/de.svg",
  "public/images/flags/fr.png",
  "src/assets/icons/icon-bell.svg",
  "src/assets/icons/trash.svg",
  "src/assets/logo.svg",
];

function leadsTo(line: string): string[] {
  const built = createBuiltPaths();
  const text = `\n${line}`;
  const file = { relPath: "src/app.tsx", absPath: "/repo/src/app.tsx", text };
  built.read({ ...file, lines: text.split("\n") });
  const images = IMAGES.map((relPath, i) => ({
    id: i,
    sourceId: 1,
    relPath,
    name: posix.basename(relPath),
  }));
  const hits = built.hitsFor(images, 50);
  expect(hits.every(({ line: at, sure }) => at === 2 && !sure)).toBe(true);
  return [...new Set(hits.map(({ assetId }) => IMAGES[assetId] ?? ""))];
}

const FLAGS = IMAGES.slice(0, 2);
const ICONS = IMAGES.slice(2, 4);

describe("lines that put a path together", () => {
  it("lead to the files the path could mean", () => {
    // biome-ignore-start lint/suspicious/noTemplateCurlyInString: these are lines of code to read
    expect(leadsTo("<img src={`/images/flags/${code}.svg`} />")).toEqual([IMAGES[0]]);
    expect(leadsTo("const url = `@/assets/icons/${name}`;")).toEqual(ICONS);
    expect(leadsTo("require(`../assets/icons/icon-${name}.svg`)")).toEqual([IMAGES[2]]);
    // biome-ignore-end lint/suspicious/noTemplateCurlyInString: these are lines of code to read
    expect(leadsTo("const src = '/images/flags/' + code + '.png';")).toEqual([IMAGES[1]]);
    expect(leadsTo('import.meta.glob("./assets/icons/*.svg")')).toEqual(ICONS);
    expect(leadsTo('import.meta.glob("/public/images/flags/*.{svg,png}")')).toEqual(FLAGS);
    expect(leadsTo('require.context("./assets/icons", false, /svg$/)')).toEqual(ICONS);
  });

  it("lead nowhere when they are about something else", () => {
    // biome-ignore-start lint/suspicious/noTemplateCurlyInString: these are lines of code to read
    expect(leadsTo("fetch(`/api/icons/${id}.svg`)")).toEqual([]);
    expect(leadsTo("router.push(`/flags/${code}`)")).toEqual([]);
    expect(leadsTo("// `/images/flags/${code}.svg`")).toEqual([]);
    expect(leadsTo("`https://cdn.example.com/images/flags/${code}.svg`")).toEqual([]);
    expect(leadsTo("`/images/flags/${code}/large.svg`")).toEqual([]);
    // biome-ignore-end lint/suspicious/noTemplateCurlyInString: these are lines of code to read
    expect(leadsTo("const a = total / 2 + rest / 3;")).toEqual([]);
  });
});
