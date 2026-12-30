import type { RefObject } from "react";
import { EASE_OUT_EXPO } from "@/lib/motion";
import type { Stock } from "@/lib/search/stock";
import type { Wall } from "@/lib/wall/wall";

const FLYING = 60;
export const FLIGHT_MS = 200;
const ARC_STEPS = 16;

export type Spot = { x: number; y: number; size: number };
export type Spots = Map<number, DOMRect>;

function tilesIn(box: HTMLElement): HTMLElement[] {
  return [...box.querySelectorAll<HTMLElement>("[data-tile]")];
}

export function tileSpots(box: HTMLElement): Spots {
  return new Map(
    tilesIn(box).flatMap((tile): [number, DOMRect][] => {
      const face = tile.firstElementChild;
      return face ? [[Number(tile.dataset.tile), face.getBoundingClientRect()]] : [];
    }),
  );
}

export function flyTiles(box: HTMLElement, before: Spots, origin: (id: number) => Spot | null) {
  const moves = tilesIn(box)
    .slice(0, FLYING)
    .flatMap((tile) => {
      const face = tile.firstElementChild;
      const to = face?.getBoundingClientRect();
      if (!face || !to || to.top > window.innerHeight) return [];
      const id = Number(tile.dataset.tile);
      const old = before.get(id);
      if (old) return [{ face, dx: old.left - to.left, dy: old.top - to.top, scale: 1 }];
      const from = origin(id);
      if (!from) return [];
      const dx = from.x - to.width / 2 - to.left;
      const dy = from.y - to.height / 2 - to.top;
      return [{ face, dx, dy, scale: from.size / to.width }];
    });

  for (const { face, dx, dy, scale } of moves) {
    if (Math.hypot(dx, dy) < 1) continue;
    face.animate(pathTo(dx, dy, scale), { duration: FLIGHT_MS, easing: EASE_OUT_EXPO });
  }
}

function pathTo(dx: number, dy: number, scale: number, lift = 0): Keyframe[] {
  const steps = lift === 0 ? 1 : ARC_STEPS;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const left = 1 - i / steps;
    const y = dy * left - lift * Math.sin(Math.PI * left);
    return { transform: `translate(${dx * left}px,${y}px) scale(${1 + (scale - 1) * left})` };
  });
}

type Flight = {
  target: Element;
  ghost: HTMLElement;
  from: Spot;
  duration: number;
  easing: string;
  lift?: number;
  onLand?: (dx: number, dy: number) => void;
};

export function flyFromWall({ target, ghost, from, duration, easing, lift, onLand }: Flight) {
  const to = target.getBoundingClientRect();
  ghost.style.cssText += `;position:fixed;z-index:6;pointer-events:none;left:${to.left}px;top:${to.top}px;width:${to.width}px;height:${to.height}px`;
  document.body.append(ghost);
  const dx = from.x - to.left - to.width / 2;
  const dy = from.y - to.top - to.height / 2;
  const hidden = target.animate([{ opacity: 0 }, { opacity: 0 }], { duration });
  const flight = ghost.animate(pathTo(dx, dy, from.size / to.width, lift), {
    duration,
    easing,
    fill: "forwards",
  });
  flight.onfinish = () => {
    ghost.remove();
    onLand?.(dx, dy);
  };
  return () => {
    hidden.cancel();
    flight.cancel();
    ghost.remove();
  };
}

export function originIn(wall: RefObject<Wall | null>, stock: Stock) {
  return (id: number): Spot | null => {
    const item = stock.byId.get(id);
    const grid = document.getElementById("wall")?.getBoundingClientRect();
    if (!item || !grid || !wall.current) return null;
    const { x, y, size } = wall.current.layout;
    return { x: grid.left + (x[item.index] ?? 0), y: grid.top + (y[item.index] ?? 0), size };
  };
}
