import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { FRAME_TILES, frameAt, PHONE, sizeOf, WIDE } from "@/site/demo/wall";
import ids from "@/site/demo/wall.json";

const demo = join(import.meta.dirname, "../site/public/demo");
const sheets = [PHONE, WIDE];

describe("the wall on the landing page", () => {
  it.each(sheets)("keeps the frame of every icon over that icon in $file", (sheet) => {
    const { rows } = sizeOf(sheet, ids.length);
    for (const index of ids.keys()) {
      const frame = frameAt(index, ids.length, sheet);
      const column = (index % sheet.columns) + 1;
      const row = Math.floor(index / sheet.columns) + 1;
      expect(column - frame.column).toBeGreaterThanOrEqual(0);
      expect(column - frame.column).toBeLessThan(FRAME_TILES);
      expect(row - frame.row).toBeGreaterThanOrEqual(0);
      expect(row - frame.row).toBeLessThan(FRAME_TILES);
      expect(frame.column + FRAME_TILES - 1).toBeLessThanOrEqual(sheet.columns);
      expect(frame.row + FRAME_TILES - 1).toBeLessThanOrEqual(rows);
    }
  });

  it.each(sheets)("has a drawing of the size the page expects in $file", async (sheet) => {
    const { width, height } = await sharp(join(demo, sheet.file)).metadata();
    expect({ width, height }).toMatchObject({
      width: sizeOf(sheet, ids.length).width,
      height: sizeOf(sheet, ids.length).height,
    });
  });

  it("only shows icons the demo has", () => {
    const { images } = JSON.parse(readFileSync(join(demo, "project.json"), "utf8"));
    const icons = new Set(
      images
        .filter(({ kind }: { kind: string }) => kind === "icon")
        .map(({ id }: { id: number }) => id),
    );
    expect(ids.every((id) => icons.has(id) && existsSync(join(demo, "files", `${id}.svg`)))).toBe(
      true,
    );
  });
});
