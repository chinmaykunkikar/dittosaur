export type Box = { left: number; top: number; right: number; bottom: number };

export type Placement = {
  left: number;
  width: number;
  top: number | null;
  bottom: number | null;
  most: number;
  origin: string;
};

const WIDTH = 360;
const GAP = 8;
const MARGIN = 12;
const ROOMY = 500;
const LEAST = 160;

function clamp(value: number, low: number, high: number): number {
  return Math.max(low, Math.min(high, value));
}

function inside({ left, top, right, bottom }: Box): Box {
  return {
    left: left + MARGIN,
    top: top + MARGIN,
    right: right - MARGIN,
    bottom: bottom - MARGIN,
  };
}

function isAbove(box: Box, room: Box, before: Placement | null): boolean {
  if (before) return before.top !== null;
  return box.top + box.bottom < room.top + room.bottom;
}

export function placeUnder(tile: Box, area: Box, before: Placement | null = null): Placement {
  const room = inside(area);
  const width = Math.min(WIDTH, room.right - room.left);
  const isHigh = isAbove(tile, room, before);
  const left = clamp((tile.left + tile.right - width) / 2, room.left, room.right - width);
  if (isHigh) {
    const top = clamp(tile.bottom + GAP, room.top, room.bottom - LEAST);
    return { left, width, top, bottom: null, most: room.bottom - top, origin: "top" };
  }
  const bottom = clamp(tile.top - GAP, room.top + LEAST, room.bottom);
  return { left, width, top: null, bottom, most: bottom - room.top, origin: "bottom" };
}

export function placeBeside(icon: Box, area: Box, before: Placement | null = null): Placement {
  const room = inside(area);
  const width = Math.min(WIDTH, room.right - room.left);
  const isHigh = isAbove(icon, room, before);
  const fitsRight = icon.right + GAP + width <= room.right;
  const fitsLeft = icon.left - GAP - width >= room.left;

  if (!fitsRight && !fitsLeft) return placeUnder(icon, area, before);

  const left = fitsRight ? icon.right + GAP : icon.left - GAP - width;
  const side = fitsRight ? "left" : "right";
  if (isHigh) {
    const top = clamp(Math.min(icon.top, room.bottom - ROOMY), room.top, room.bottom);
    return { left, width, top, bottom: null, most: room.bottom - top, origin: `top ${side}` };
  }
  const bottom = clamp(Math.max(icon.bottom, room.top + ROOMY), room.top, room.bottom);
  return { left, width, top: null, bottom, most: bottom - room.top, origin: `bottom ${side}` };
}

export function hangFrom(button: Box, area: Box): Placement {
  const room = inside(area);
  const width = Math.min(WIDTH + 40, room.right - room.left);
  const left = clamp(button.right - width, room.left, room.right - width);
  const top = button.bottom + GAP;
  return { left, width, top, bottom: null, most: room.bottom - top, origin: "top right" };
}
