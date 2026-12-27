import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";
import { scan } from "@/lib/indexer/scan";

let root = "";
beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "dittosaur-scan-"));
  await Promise.all(["a.svg", "b.png", "c.txt"].map((name) => writeFile(join(root, name), "x")));
});
afterAll(() => rm(root, { recursive: true, force: true }));

it.each([
  [["svg"], ["a.svg"]],
  [
    ["svg", "png"],
    ["a.svg", "b.png"],
  ],
])("finds the files with the extensions %j", async (extensions, found) => {
  const files = await scan(root, { extensions, ignore: [] });
  expect(files.map(({ name }) => name).sort()).toEqual(found);
});
