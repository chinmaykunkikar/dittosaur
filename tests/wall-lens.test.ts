import { describe, expect, it } from "vitest";
import type { Item } from "@/lib/search/stock";
import { indexUnder, layOutWall, PAD } from "@/lib/wall/layout";
import {
  aimLens,
  easeLens,
  type Lens,
  type LensPaint,
  paintLens,
  placeAround,
  restingLens,
} from "@/lib/wall/lens";

const FRAME_MS = 1000 / 60;
const items = Array.from({ length: 400 }, (_, index) => ({
  index,
  across: index % 20,
  down: Math.floor(index / 20),
})) as Item[];
const layout = layOutWall(items, 700, 700);
const middle = layout.at[layout.columns * 9 + 9] as number;
const beside = layout.at[layout.columns * 9 + 10] as number;

function run(lens: Lens, calm = false): Lens[] {
  const seen: Lens[] = [];
  let now = { lens, still: false };
  while (!now.still && seen.length < 200) {
    now = easeLens(now.lens, FRAME_MS, calm);
    seen.push(now.lens);
  }
  return seen;
}

function restOn(index: number): Lens {
  return run(aimLens(layout, restingLens(), index)).at(-1) as Lens;
}

function penWith(state: Record<string, unknown>) {
  return new Proxy(state, { get: (now, name) => now[name as string] ?? (() => undefined) });
}

function paintOn(pen: Record<string, unknown>): LensPaint {
  const canvas = { width: 800, height: 800, style: {}, getContext: () => pen };
  return {
    canvas: canvas as unknown as HTMLCanvasElement,
    scrolled: 0,
    hidden: 0,
    ink: "black",
    paper: "white",
    theirs: "blue",
    marked: null,
    faded: () => false,
    lit: () => false,
    stamp: () => {},
  };
}

describe("the frame on the wall", () => {
  it("keeps its size and glides when the pointer crosses to the next icon", () => {
    const from = restOn(middle);
    const seen = run(aimLens(layout, from, beside));
    const steps = seen.map((lens, n) => lens.x - (seen[n - 1] ?? from).x);
    expect(seen.every((lens) => lens.grow === 1)).toBe(true);
    expect(steps.every((step) => step >= 0)).toBe(true);
    expect(Math.max(...steps)).toBeLessThan(layout.stepX * 0.4);
    expect(seen.length * FRAME_MS).toBeLessThan(420);
  });

  it("never swells two icons by more than one icon's worth", () => {
    for (const { swell } of run(aimLens(layout, restOn(middle), beside))) {
      expect([...swell.values()].reduce((sum, grown) => sum + grown, 0)).toBeLessThanOrEqual(1.01);
    }
  });

  it("lands on the new icon and puts the old one back to size", () => {
    const last = run(aimLens(layout, restOn(middle), beside)).at(-1) as Lens;
    expect([last.x, last.y]).toEqual([last.toX, last.toY]);
    expect([...last.swell]).toEqual([[beside, 1]]);
    expect(placeAround(layout, last, middle).size).toBe(layout.size);
    expect(placeAround(layout, last, beside).size).toBeGreaterThan(layout.size * 1.6);
  });

  it("appears where the pointer is instead of flying in, and leaves nothing behind", () => {
    const first = easeLens(aimLens(layout, restingLens(), beside), FRAME_MS, false).lens;
    expect(first.x).toBe(first.toX);
    const gone = run({ ...restOn(middle), on: false, index: -1 }).at(-1) as Lens;
    expect([gone.grow, gone.swell.size]).toEqual([0, 0]);
  });

  it("changes in one step with reduced motion", () => {
    const seen = run(aimLens(layout, restOn(middle), beside), true);
    expect(seen).toHaveLength(1);
    expect(seen[0]?.x).toBe(seen[0]?.toX);
  });

  it("draws dimmed icons solid before fading them, so two-layer icons keep both layers", () => {
    const pen = penWith({ globalAlpha: 1 });
    const seen: unknown[] = [];
    paintLens(layout, restOn(middle), {
      ...paintOn(pen),
      faded: () => true,
      stamp: () => seen.push(pen.globalAlpha),
    });
    expect(seen.length).toBeGreaterThan(50);
    expect(new Set(seen)).toEqual(new Set([1]));
  });

  it("frames every match in blue, except the one the pointer is on", () => {
    const frames: unknown[] = [];
    const pen = penWith({ strokeRect: () => frames.push(pen.strokeStyle) });
    const matches = [middle, beside];
    paintLens(layout, restOn(middle), { ...paintOn(pen), lit: (i) => matches.includes(i) });
    expect(frames).toEqual(["blue", "black"]);
  });
});

describe("an icon beside the edge of what can be seen", () => {
  const half = (layout.size * 1.7 * 1.16) / 2;
  const y = layout.y[middle] as number;

  it.each([
    ["covered from above", { top: y - layout.stepY / 2, bottom: layout.height }],
    ["cut off by the top of a scrolled wall", { top: y, bottom: layout.height }],
    ["cut off by the bottom", { top: 0, bottom: y + 4 }],
  ])("grows inside it when %s", (_, seen) => {
    const lens = run(aimLens(layout, restingLens(), middle, seen)).at(-1) as Lens;
    expect(lens.y - half).toBeGreaterThanOrEqual(seen.top);
    expect(lens.y + half).toBeLessThanOrEqual(seen.bottom);
    expect(placeAround(layout, lens, middle)).toMatchObject({ x: lens.x, y: lens.y });
  });

  it("doesn't draw the rows that the matches cover", () => {
    const drawn: number[] = [];
    const paint = { ...paintOn(penWith({})), stamp: (_: unknown, i: number) => drawn.push(i) };
    const hidden = y - layout.stepY / 2;
    paintLens(layout, restOn(middle), { ...paint, hidden });
    expect(drawn).toContain(middle);
    expect(drawn.every((i) => (layout.y[i] ?? 0) >= hidden)).toBe(true);
  });

  it("goes back to its own place without a jump", () => {
    const seen = { top: y, bottom: layout.height };
    const lens = run(aimLens(layout, restingLens(), middle, seen)).at(-1) as Lens;
    const places = run({ ...lens, on: false, index: -1 }).map(
      (now) => placeAround(layout, now, middle).y,
    );
    const steps = places.map((place, i) => Math.abs(place - (places[i - 1] ?? lens.y)));
    expect(Math.max(...steps)).toBeLessThan(layout.stepY * 0.4);
    expect(Math.abs((places.at(-1) as number) - y)).toBeLessThan(0.5);
  });
});

describe("what is under the pointer", () => {
  const { width, columns, stepY } = layout;
  const lastRow = PAD + stepY * (layout.at.length / columns - 0.5);

  it("is the icon whose cell it is in, up to the edge of the grid", () => {
    expect(indexUnder(layout, PAD + 1, PAD + 1)).toBe(layout.at[0]);
    expect(indexUnder(layout, width - PAD - 1, PAD + 1)).toBe(layout.at[columns - 1]);
  });

  it("is nothing in the margins, below the last row, or in a gap in that row", () => {
    expect(indexUnder(layout, PAD - 1, PAD + 1)).toBe(-1);
    expect(indexUnder(layout, width - PAD + 1, PAD + 1)).toBe(-1);
    expect(indexUnder(layout, PAD + 1, PAD - 1)).toBe(-1);
    expect(indexUnder(layout, PAD + 1, lastRow + stepY)).toBe(-1);
    const short = layOutWall(items.slice(0, 399), 700, 700);
    const gap = short.at.lastIndexOf(-1);
    expect(gap).toBeGreaterThan(0);
    const x = PAD + ((gap % short.columns) + 0.5) * short.stepX;
    const y = PAD + (Math.floor(gap / short.columns) + 0.5) * short.stepY;
    expect(indexUnder(short, x, y)).toBe(-1);
  });
});
