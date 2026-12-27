import type { RefObject } from "react";
import type { Box } from "@/lib/search/beside";
import type { Item } from "@/lib/search/stock";
import type { Aim } from "@/lib/tour/place";
import type { Step } from "@/lib/tour/steps";
import type { Wall } from "@/lib/wall/wall";

export type Anchor = Aim & { find: () => Box | null };

type Options = {
  wall: RefObject<Wall | null>;
  items: Item[];
  isPhone: boolean;
  hasMatch: boolean;
  onPoint: (item: Item) => void;
};

const FIRST_CLEAR_TILE = 3;
const THEIRS = 180;

const boxOf = (selector: string) => (): Box | null =>
  document.querySelector(selector)?.getBoundingClientRect() ?? null;

function nearestTile(): Box | null {
  const tiles = [...document.querySelectorAll("#matches [data-tile]")];
  const tile = tiles[Math.min(FIRST_CLEAR_TILE, tiles.length - 1)];
  return tile?.getBoundingClientRect() ?? null;
}

function theirsInStrip(): Box | null {
  const strip = boxOf("[data-strip]")();
  if (!strip) return null;
  const { left, top, right, bottom } = strip;
  return { left: left + THEIRS, top, right, bottom };
}

function iconNearMiddle(wall: Wall, items: Item[]): Item | null {
  const { left, top, width, height } = wall.area;
  const middle = items[Math.floor(items.length / 2)] ?? null;
  return wall.itemAt(left + width * 0.42, top + height * 0.4) ?? middle;
}

function iconOnWall({ wall, items, onPoint }: Options): () => Box | null {
  let item: Item | null = null;
  return () => {
    const engine = wall.current;
    if (!engine) return null;
    const box = item && engine.boxOf(item);
    if (box && engine.itemAt(box.x + box.width / 2, box.y + box.height / 2) === item) return box;
    item = iconNearMiddle(engine, items);
    if (!item) return null;
    onPoint(item);
    return engine.boxOf(item);
  };
}

export function anchorFor(step: Step, options: Options): Anchor {
  const { isPhone, hasMatch } = options;
  if (step === "paste") return { side: "above", fromStart: true, find: boxOf("[data-paste]") };
  if (step === "copies") return { side: "below", find: boxOf("[data-filter=copies]") };
  if (step === "icon") return { side: isPhone ? "below" : "right", find: iconOnWall(options) };
  if (isPhone) return { side: "above", fromStart: true, find: boxOf("#details") };
  if (!hasMatch) return { side: "above", fromStart: true, find: nearestTile };
  return { side: "below", fromStart: true, find: theirsInStrip };
}
