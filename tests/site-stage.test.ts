import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import type { StockImage } from "@/lib/db/queries/stock";
import type { CopySet } from "@/lib/tidy/status";
import agent from "@/site/demo/agent.json";
import cells from "@/site/demo/wall.json";
import { Spring } from "@/site/stage/actor";
import { castOf, fileNameOf } from "@/site/stage/cast";
import { type Area, gridSpots, pushedOut, rowsOf } from "@/site/stage/places";
import { guestTarget, placeScene, SCENES, type SceneName, WHOLE } from "@/site/stage/scenes";
import { type Look, laptopOf, type Mosaic, type Shape, seatsFor } from "@/site/stage/shapes";
import { SHEET, sheetSize } from "@/site/stage/sheet";

const demo = join(import.meta.dirname, "../site/public/demo");
const read = (name: string) => JSON.parse(readFileSync(join(demo, name), "utf8"));
const images: StockImage[] = read("project.json").images;
const sets: CopySet[] = read("sets.json");
const idOf = (ending: string) => images.find(({ path }) => path.endsWith(ending))?.id ?? 0;

const cast = castOf(cells, images, {
  crosses: images.filter((image) => /^(kg-)?(close|cross)\.svg$/.test(fileNameOf(image))),
  sets,
  stars: { filled: idOf("/kg-star.svg"), outline: idOf(agent.matches[0]?.relPath ?? "") },
  lights: [idOf("/kg-close.svg"), idOf("/kg-card-type-divider.svg"), idOf("/kg-expand.svg")],
});

const sizes = [
  { name: "a laptop", area: { width: 820, height: 810 }, isCompact: false },
  { name: "a small laptop", area: { width: 571, height: 640 }, isCompact: false },
  { name: "a wide screen", area: { width: 1460, height: 1080 }, isCompact: false },
  { name: "a phone", area: { width: 390, height: 232 }, isCompact: true },
  { name: "a small phone", area: { width: 320, height: 199 }, isCompact: true },
];

const mosaicIn = ({ width, height }: Area): Mosaic => ({
  side: 20,
  tiles: Array.from({ length: 180 }, (_, n) => ({
    x: width / 2 + (n % 15) * 10,
    y: height / 2 + Math.floor(n / 15) * 10,
    colour: "rgb(0, 0, 0)",
  })),
});

const look: Look = {
  ink: "#000",
  paper: "#fff",
  yours: "#f00",
  theirs: "#00f",
  font: "sans-serif",
  lights: ["red", "amber", "green"],
};

const star = { href: "star.svg", plate: { x: 0.5, y: 0.48, side: 0.92 } };

function settingFor(area: Area, isCompact: boolean, pair: number | null = null) {
  return {
    area,
    isCompact,
    cast,
    look,
    show: {
      yours: star,
      theirs: { href: "theirs.svg", plate: { x: 0.5, y: 0.5, side: 0.9 } },
      found: cast.stars.outline,
      turn: 0,
      from: null,
      words: cast.ids.slice(20, 26),
      pair,
      stays: cast.pairs[pair ?? 0]?.[0] ?? null,
    },
    drift: 3,
    pointer: null,
    from: cast.ids.map((_, n) => ({ x: n * 3, y: n * 2 })),
    mosaic: (shape: Shape) => (shape === "laptop" ? laptopOf(look, area) : mosaicIn(area)),
  };
}

describe("the stage on the landing page", () => {
  it("has a drawing of the size the page expects", async () => {
    const { width, height } = await sharp(join(demo, SHEET.file)).metadata();
    expect({ width, height }).toEqual(sheetSize(cells));
  });

  it("only shows icons the demo has", () => {
    const icons = new Set(images.filter(({ kind }) => kind === "icon").map(({ id }) => id));
    expect(cells.ids.every((id) => icons.has(id))).toBe(true);
    expect(cells.ids.every((id) => existsSync(join(demo, "files", `${id}.svg`)))).toBe(true);
    expect(cells.shaded.every((id) => cells.ids.includes(id))).toBe(true);
  });

  it("can show every icon the page talks about", () => {
    const named = [
      ...cast.crosses,
      ...cast.pairs.flat(),
      ...Object.values(cast.stars),
      ...cast.lights,
    ];
    expect(named.filter((id) => !cells.ids.includes(id))).toEqual([]);
  });

  describe.each(sizes)("on $name", ({ area, isCompact }) => {
    it.each(Object.keys(SCENES) as SceneName[])("gives every icon a place in %s", (scene) => {
      const targets = placeScene(scene, settingFor(area, isCompact));
      expect(targets).toHaveLength(cells.ids.length);
      for (const { x, y, side } of targets) {
        expect(Number.isFinite(x + y + side)).toBe(true);
        expect(side).toBeGreaterThan(0);
      }
    });

    it.each(Object.keys(SCENES) as SceneName[])("keeps what %s is about in view", (scene) => {
      const front = placeScene(scene, settingFor(area, isCompact)).filter((t) => t.isFront);
      for (const { x, y, side, plate = WHOLE } of front) {
        const half = (side * plate.side) / 2;
        expect(x - half).toBeGreaterThanOrEqual(0);
        expect(x + half).toBeLessThanOrEqual(area.width);
        expect(y - half).toBeGreaterThanOrEqual(0);
        expect(y + half).toBeLessThanOrEqual(area.height);
      }
    });

    it("keeps nine hits for a word, and their names, on the stage", () => {
      const setting = settingFor(area, isCompact);
      const show = { ...setting.show, words: cast.ids.slice(20, 29) };
      const hits = placeScene("words", { ...setting, show }).filter(({ isFront }) => isFront);
      expect(hits).toHaveLength(9);
      expect(Math.min(...hits.map(({ y, side }) => y - side / 2))).toBeGreaterThanOrEqual(0);
      const lowest = Math.max(...hits.map(({ caption }) => caption?.y ?? 0));
      expect(lowest).toBeLessThan(area.height - 10);
    });

    it("shows every duplicate until someone picks one, then only that pair", () => {
      const frontOf = (pair: number | null) =>
        placeScene("pairs", settingFor(area, isCompact, pair)).filter(({ caption }) => caption);
      expect(frontOf(2).map(({ caption }) => caption?.note)).toEqual(["Stays", "To delete"]);
      expect(frontOf(null).every(({ caption }) => !caption?.note)).toBe(true);
      expect(placeScene("pairs", settingFor(area, isCompact, 2))).toEqual(
        placeScene("pair", settingFor(area, isCompact, 2)),
      );
    });

    it("puts the lights of the window on the laptop, each on its own icon", () => {
      const targets = placeScene("laptop", settingFor(area, isCompact));
      const lights = cast.lights.map((id) => targets[cast.ids.indexOf(id)]);
      expect(lights.map((light) => light?.tile?.colour)).toEqual(look.lights);
      const { tiles } = laptopOf(look, area);
      const seats = new Set(targets.map(({ x, y }) => `${x} ${y}`));
      expect(seats.size).toBe(tiles.length + 3);
    });

    it("lines up the two drawings of a match", () => {
      const setting = settingFor(area, isCompact);
      const theirs = placeScene("hero", setting).find((target) => target.isFront);
      const yours = guestTarget(setting);
      if (!theirs?.plate || !yours?.plate) throw new Error("a match has two drawings");
      const middleOf = ({ x, side, plate = WHOLE }: typeof theirs) => x + (plate.x - 0.5) * side;
      expect(middleOf(theirs)).toBeCloseTo(middleOf(yours), 5);
      expect(theirs.side * theirs.plate.side).toBeCloseTo(yours.side * yours.plate.side, 5);
    });
  });

  it("comes to rest exactly where it was sent", () => {
    const spring = new Spring();
    spring.put(-400);
    for (let n = 0; n < 240; n++) spring.step(120, 9, 1 / 120);
    expect(spring.at).toBeCloseTo(120, 1);
  });

  it("moves the same distance at 60 and at 120 frames a second", () => {
    const [slow, fast] = [new Spring(), new Spring()];
    for (let n = 0; n < 12; n++) slow.step(100, 9, 1 / 60);
    for (let n = 0; n < 24; n++) fast.step(100, 9, 1 / 120);
    expect(slow.at).toBeCloseTo(fast.at, 6);
  });

  it("uses every tile of a shape, also when there are fewer tiles than icons", () => {
    const mosaic = mosaicIn({ width: 400, height: 400 });
    const seats = seatsFor(
      cells.ids.map((_, n) => ({ x: (n * 37) % 400, y: (n * 91) % 400 })),
      mosaic,
    );
    expect(new Set(seats.map(({ x, y }) => `${x} ${y}`)).size).toBe(mosaic.tiles.length);
  });

  it("splits a number of icons over rows without leaving one out", () => {
    for (let count = 0; count <= 12; count++) {
      const rows = rowsOf(count, 3);
      expect(rows.reduce((sum, columns) => sum + columns, 0)).toBe(count);
      expect(Math.max(...rows)).toBeLessThanOrEqual(3);
      const grid = { rows, side: 10, across: 12, down: 12 };
      expect(gridSpots(grid, { x: 0, y: 0 })).toHaveLength(count);
    }
  });

  it("opens the wall around the match", () => {
    const middle = { x: 50, y: 50 };
    const { x, y } = pushedOut({ x: 51, y: 50 }, middle, 30);
    expect(Math.hypot(x - 50, y - 50)).toBeGreaterThan(30);
    const centred = pushedOut(middle, middle, 30);
    expect(Math.hypot(centred.x - 50, centred.y - 50)).toBeGreaterThan(30);
  });

  it.each(sizes)("never stacks the hero's icons in a line beside the match on $name", (size) => {
    const { width, height } = size.area;
    const spots = placeScene("hero", settingFor(size.area, size.isCompact));
    const above = spots.filter(({ x }) => Math.abs(x - width / 2) < 1);
    const beside = spots.filter(({ y }) => Math.abs(y - height / 2) < 1);
    expect(above.length).toBeLessThan(5);
    expect(beside.length).toBeLessThan(5);
  });
});
