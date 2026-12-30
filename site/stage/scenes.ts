import type { Plate } from "@/site/demo/sample";
import type { Cast } from "./cast";
import {
  type Area,
  apart,
  chance,
  fieldSpots,
  gridSpots,
  middleOf,
  type Point,
  pushedOut,
  ringSpots,
  rowsOf,
  type Spot,
  shortSide,
  wallSpots,
} from "./places";
import { type Look, type Mosaic, type Shape, seatsFor } from "./shapes";
import type { Show } from "./show";

export type Ink = "ink" | "paper" | "yours" | "theirs";
export type Colour = Ink | "own";
export type Key = { ink: Ink; text: string };
export type Caption = Point & {
  room: number;
  name?: string;
  note?: string;
  keys?: Key[];
  isLight?: boolean;
};
export type Target = Spot & {
  alpha: number;
  colour: Colour;
  isFront?: boolean;
  isBlended?: boolean;
  plate?: Plate;
  tile?: { side: number; colour: string };
  caption?: Caption;
};
export type Setting = {
  area: Area;
  isCompact: boolean;
  cast: Cast;
  show: Show;
  look: Look;
  drift: number;
  pointer: Point | null;
  from: Point[];
  mosaic: (shape: Shape) => Mosaic;
};
type Scene = {
  panel: Ink | "sunken";
  isAlive?: boolean;
  place: (setting: Setting) => Target[];
};

export const WHOLE: Plate = { x: 0.5, y: 0.5, side: 1 };
const FAINT = 0.12;
const RING_SIDE = 20;
const RING_ROOM = RING_SIDE * 3.6;
const LABEL = 20;

const heroFigure = ({ area, isCompact }: Setting) => shortSide(area) * (isCompact ? 0.54 : 0.44);

export function fitted(plate: Plate, middle: Point, figure: number): Spot {
  const side = figure / plate.side;
  return {
    x: middle.x + (0.5 - plate.x) * side,
    y: middle.y + (0.5 - plate.y) * side,
    side,
  };
}

export function guestTarget(setting: Setting): Target | null {
  const { yours, theirs } = setting.show;
  if (!yours) return null;
  const middle = middleOf(setting.area);
  const figure = heroFigure(setting);
  const mine: Key = { ink: "yours", text: "Yours" };
  return {
    ...fitted(yours.plate, middle, figure),
    alpha: 1,
    colour: "yours",
    isFront: true,
    isBlended: true,
    plate: yours.plate,
    caption: {
      x: middle.x,
      y: middle.y + figure * 0.5 + (setting.isCompact ? 14 : 30),
      room: setting.area.width,
      keys: theirs ? [mine, { ink: "theirs", text: "The project’s" }] : [mine],
    },
  };
}

export function guestStart({ area, isCompact, show: { from } }: Setting, target: Target): Target {
  const side = target.side * 0.3;
  return isCompact
    ? { ...target, x: from?.x ?? area.width / 2, y: area.height + side, side }
    : { ...target, x: -side, y: from?.y ?? area.height / 2, side };
}

function crowded(spot: Spot, middle: Point, radius: number): Spot {
  const away = Math.hypot(spot.x - middle.x, spot.y - middle.y);
  const room = away / Math.hypot(away, radius);
  return { ...pushedOut(spot, middle, radius), side: spot.side * (0.5 + 0.5 * room) };
}

function loosened(spot: Spot, n: number): Spot {
  const most = spot.side * 0.6;
  return {
    ...spot,
    x: spot.x + (chance(n) - 0.5) * most,
    y: spot.y + (chance(n + 500) - 0.5) * most,
  };
}

function hero(setting: Setting): Target[] {
  const { area, cast, show } = setting;
  const middle = middleOf(area);
  const figure = heroFigure(setting);
  const opened = wallSpots(cast.ids.length, area).map((spot, n) =>
    crowded(loosened(spot, n), middle, figure * 0.86),
  );
  return apart(opened, 6).map((spot, n) => {
    if (show.theirs && cast.ids[n] === show.found) {
      const { plate } = show.theirs;
      return {
        ...fitted(plate, middle, figure),
        alpha: 1,
        colour: "theirs",
        isFront: true,
        isBlended: true,
        plate,
      };
    }
    return { ...spot, alpha: 1, colour: "own" };
  });
}

const under = ({ x, y, side }: Spot) => ({ x, y: y + side * 0.6 });

const isBehindCaption = (spot: Spot, { x, y, side }: Spot) =>
  Math.abs(spot.x - x) < side * 0.75 &&
  spot.y + spot.side / 2 > y + side * 0.55 &&
  spot.y - spot.side / 2 < y + side * 0.6 + 40;

function crosses({ area, isCompact, cast }: Setting): Target[] {
  const side = Math.min(area.width / 4, area.height / (isCompact ? 3.5 : 3.3));
  const across = side * (isCompact ? 1.5 : 1.25);
  const middle = { x: area.width / 2, y: area.height / 2 - side * 0.12 };
  const spots = gridSpots(
    { rows: rowsOf(cast.crosses.length, 3), side, across, down: side * 1.46 },
    middle,
  );
  return wallSpots(cast.ids.length, area).map((spot, n) => {
    const own = spots[cast.crosses.indexOf(cast.ids[n] ?? 0)];
    if (!own) {
      const isUnderText = spots.some((cross) => isBehindCaption(spot, cross));
      return { ...spot, alpha: isUnderText ? 0 : FAINT, colour: "own" };
    }
    const caption = {
      ...under(own),
      room: across * 0.96,
      name: cast.names[n],
      note: isCompact ? undefined : cast.packages[n],
    };
    return { ...own, alpha: 1, colour: "theirs", isFront: true, caption };
  });
}

function words({ area, isCompact, cast, show, drift }: Setting): Target[] {
  const hits = show.words.filter((id) => cast.ids.includes(id));
  const rows = rowsOf(hits.length, 3);
  const columns = rows[0] ?? 0;
  const label = isCompact ? 22 : 44;
  const side = Math.min(
    area.width / (columns + 1.4),
    area.height * (rows.length > 1 ? 0.24 : 0.3),
    shortSide(area) * 0.4,
  );
  const across = Math.min((area.width * 0.94) / Math.max(1, columns), side * 1.7);
  const down = side + label;
  const spots = gridSpots(
    { rows, side, across, down },
    { x: area.width / 2, y: area.height / 2 - label / 3 },
  );
  const hole = hits.length
    ? { width: columns * across * 1.2, height: rows.length * down * 1.36 + 24 }
    : { width: 40, height: 40 };
  return fieldSpots(cast.ids.length, area, hole, drift * 0.04).map((spot, n) => {
    const own = spots[hits.indexOf(cast.ids[n] ?? 0)];
    if (!own) return { ...spot, alpha: 0.9, colour: "ink" };
    const caption = { ...under(own), room: across * 0.96, name: cast.names[n] };
    return { ...own, alpha: 1, colour: "ink", isFront: true, caption };
  });
}

function extras({ area, isCompact, cast, drift }: Setting): Map<number, Target> {
  const inPairs = new Set(cast.pairs.flat());
  const rest = cast.ids.flatMap((id, n) => (inPairs.has(id) ? [] : [n]));
  if (isCompact) {
    const spots = wallSpots(cast.ids.length, area);
    return new Map(
      rest.map((n) => [n, { ...(spots[n] as Spot), alpha: FAINT, colour: "own" as const }]),
    );
  }
  const spots = ringSpots(rest.length, area, RING_SIDE, drift * 11);
  return new Map(
    rest.map((n, place) => [n, { ...(spots[place] as Spot), alpha: 0.8, colour: "ink" as const }]),
  );
}

type Overlap = { spot: Spot; isSecond: boolean; open: number };

const overlapped = ({ spot, isSecond, open }: Overlap): Target => {
  const way = isSecond ? 1 : -1;
  return {
    x: spot.x + way * spot.side * open * 0.8,
    y: spot.y + way * spot.side * open * 0.3,
    side: spot.side * 0.88,
    alpha: 1,
    colour: isSecond ? "ink" : "theirs",
    isFront: true,
    isBlended: true,
  };
};

const openness = (pointer: Point | null, { x, y, side }: Spot) =>
  pointer && Math.hypot(pointer.x - x, pointer.y - y) < side * 0.6 ? 0.34 : 0.045;

const placeOfPair = ({ pairs }: Cast, id: number) => pairs.findIndex((pair) => pair.includes(id));

function pairs(setting: Setting): Target[] {
  const { area, isCompact, cast, pointer } = setting;
  const rows = isCompact ? [4, 3] : [2, 3, 2];
  const side = Math.min(
    area.width / (Math.max(...rows) * 1.32 + (isCompact ? 0.2 : 1.1)),
    area.height / (rows.length * 1.32 + (isCompact ? 0.4 : 1.1)),
    isCompact ? area.height : (area.height - RING_ROOM * 2 - LABEL) / (rows.length * 1.36 - 0.26),
  );
  const middle = { x: area.width / 2, y: area.height / 2 - (isCompact ? 0 : LABEL / 2) };
  const spots = gridSpots({ rows, side, across: side * 1.32, down: side * 1.36 }, middle);
  const others = extras(setting);
  return cast.ids.map((id, n) => {
    const place = placeOfPair(cast, id);
    const spot = spots[place];
    if (!spot) return others.get(n) as Target;
    const isSecond = cast.pairs[place]?.[0] !== id;
    const isLabelled = !isCompact && !isSecond;
    return {
      ...overlapped({ spot, isSecond, open: openness(pointer, spot) }),
      caption: isLabelled ? { ...under(spot), room: side * 1.32, name: cast.names[n] } : undefined,
    };
  });
}

function fateOf(id: number, stays: number | null) {
  if (stays === null || stays === id) {
    return { colour: "theirs" as const, size: 1, note: "Stays", alpha: 1 };
  }
  return { colour: "ink" as const, size: 0.72, note: "To delete", alpha: 0.3 };
}

function pair(setting: Setting): Target[] {
  const { area, isCompact, cast, pointer, show } = setting;
  const figure = Math.min(area.width * 0.31, area.height * (isCompact ? 0.52 : 0.4));
  const line = area.height * (isCompact ? 0.42 : 0.41);
  const row = cast.pairs.length - 1;
  const small = gridSpots(
    { rows: [row], side: 48, across: Math.min(84, (area.width * 0.8) / row), down: 0 },
    { x: area.width / 2, y: area.height * 0.84 },
  );
  const others = extras(setting);
  const wall = wallSpots(cast.ids.length, area);
  const ends = [-1, 1].map((way) => ({
    x: area.width / 2 + way * figure * 0.74,
    y: line,
    side: figure,
  }));
  const behind = (spot: Target): Target =>
    isCompact && ends.some((end) => isBehindCaption(spot, end)) ? { ...spot, alpha: 0 } : spot;
  return cast.ids.map((id, n) => {
    const place = placeOfPair(cast, id);
    if (place < 0) return behind(others.get(n) as Target);
    const isSecond = cast.pairs[place]?.[0] !== id;
    if (place !== show.pair) {
      const spot = small[place > show.pair ? place - 1 : place] as Spot;
      if (isCompact) return behind({ ...(wall[n] as Spot), alpha: FAINT, colour: "own" });
      return overlapped({ spot, isSecond, open: openness(pointer, spot) });
    }
    const { colour, size, note, alpha } = fateOf(id, show.stays);
    const x = area.width / 2 + (isSecond ? 1 : -1) * figure * 0.74;
    return {
      x,
      y: line,
      side: figure * size,
      alpha,
      colour,
      isFront: true,
      caption: { x, y: line + figure * 0.6, room: figure * 1.4, name: cast.names[n], note },
    };
  });
}

function stars({ area, isCompact, cast, drift }: Setting): Target[] {
  const side = Math.min(area.width * 0.39, area.height * 0.56);
  const { filled, outline } = cast.stars;
  return cast.ids.map((id, n) => {
    if (id === filled || id === outline) {
      const spot = {
        x: area.width / 2 + (id === filled ? -1 : 1) * side * 0.58,
        y: area.height * (isCompact ? 0.42 : 0.46),
        side,
      };
      return {
        ...spot,
        alpha: 1,
        colour: id === filled ? "ink" : "paper",
        isFront: true,
        caption: {
          ...under({ ...spot, side: side * 0.94 }),
          room: side * (isCompact ? 1.26 : 1.12),
          name: cast.names[n],
          note: id === filled ? "Found by its name" : "Found by its shape",
          isLight: true,
        },
      };
    }
    const size = chance(n + 900);
    const spot = {
      x: chance(n) * area.width,
      y: chance(n + 500) * area.height,
      side: 9 + size * 17,
    };
    const glow = 0.5 + 0.5 * Math.sin(drift * 1.1 + size * 40);
    return {
      ...pushedOut(spot, middleOf(area), side * 1.05),
      alpha: 0.3 + 0.5 * glow * size,
      colour: "paper",
    };
  });
}

function shaped(shape: Shape, colourOn: (tile: string, look: Look) => Ink = () => "paper") {
  return ({ from, mosaic, look }: Setting): Target[] => {
    const whole = mosaic(shape);
    return seatsFor(from, whole).map(({ x, y, colour }) => ({
      x,
      y,
      side: whole.side * 0.7,
      alpha: 1,
      colour: colourOn(colour, look),
      tile: { side: whole.side * 0.94, colour },
    }));
  };
}

function laptop(setting: Setting): Target[] {
  const { cast, from, mosaic } = setting;
  const { side, lights = [] } = mosaic("laptop");
  const lightOf = (n: number) => lights[cast.lights.indexOf(cast.ids[n] ?? 0)];
  const others = from.filter((_, n) => !lightOf(n));
  const seated = shaped("laptop")({ ...setting, from: others }).values();
  return from.map((_, n) => {
    const light = lightOf(n);
    if (!light) return seated.next().value as Target;
    const { x, y, colour } = light;
    const tile = { side: side * 0.94, colour };
    return { x, y, side: side * 0.7, alpha: 1, colour: "ink", tile };
  });
}

export const SCENES = {
  hero: { panel: "sunken", place: hero },
  crosses: { panel: "paper", place: crosses },
  words: { panel: "yours", isAlive: true, place: words },
  pairs: { panel: "sunken", isAlive: true, place: pairs },
  pair: { panel: "sunken", isAlive: true, place: pair },
  stars: { panel: "theirs", isAlive: true, place: stars },
  laptop: { panel: "paper", place: laptop },
  prompt: {
    panel: "ink",
    place: shaped("prompt", (tile) => (tile === "rgb(255, 255, 255)" ? "ink" : "paper")),
  },
  question: { panel: "paper", place: shaped("question") },
  dinosaur: { panel: "paper", place: shaped("dinosaur") },
} satisfies Record<string, Scene>;

export type SceneName = keyof typeof SCENES;
export const sceneOf = (name: SceneName): Scene => SCENES[name];
export const placeScene = (name: SceneName, setting: Setting) => sceneOf(name).place(setting);
