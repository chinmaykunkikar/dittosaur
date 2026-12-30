export type Box = { left: number; top: number; right: number; bottom: number };
export type Side = "above" | "below" | "left" | "right";
export type Aim = { side: Side; fromStart?: boolean };
export type Size = { width: number; height: number };
export type Spot = { left: number; top: number; arrow: number };

const GAP = 14;
const MARGIN = 12;
const ARROW_INSET = 14;
const ARROW_FROM_START = 44;

function clamp(value: number, low: number, high: number): number {
  return Math.max(low, Math.min(high, value));
}

export function placeNote(target: Box, note: Size, room: Size, { side, fromStart }: Aim): Spot {
  const [midX, midY] = [(target.left + target.right) / 2, (target.top + target.bottom) / 2];
  const inX = (left: number) => clamp(left, MARGIN, room.width - note.width - MARGIN);
  const inY = (top: number) => clamp(top, MARGIN, room.height - note.height - MARGIN);
  if (side === "left" || side === "right") {
    const top = inY(midY - note.height / 3);
    const arrow = clamp(midY - top, ARROW_INSET, note.height - ARROW_INSET);
    const left = side === "left" ? target.left - GAP - note.width : target.right + GAP;
    return { left: inX(left), top, arrow };
  }
  const left = inX(fromStart ? target.left : midX - note.width / 2);
  const top = side === "above" ? target.top - GAP - note.height : target.bottom + GAP;
  const arrow = clamp(midX - left, ARROW_INSET, note.width - ARROW_INSET);
  return { left, top: inY(top), arrow: fromStart ? ARROW_FROM_START : arrow };
}
