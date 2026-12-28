export type Point = { x: number; y: number };
export type Area = { width: number; height: number };
export type Spot = Point & { side: number };

const GOLDEN_ANGLE = 2.39996;

export const shortSide = ({ width, height }: Area) => Math.min(width, height);
export const middleOf = ({ width, height }: Area): Point => ({ x: width / 2, y: height / 2 });
export const chance = (seed: number) => {
  const wave = Math.sin(seed * 127.1 + 11.7) * 43758.5453;
  return wave - Math.floor(wave);
};

export function wallSpots(count: number, area: Area): Spot[] {
  const { width, height } = area;
  const columns = Math.max(6, Math.round(Math.sqrt((count * width) / height)));
  const rows = Math.ceil(count / columns);
  const cell = Math.min(width / (columns + 0.6), height / (rows + 0.6));
  const left = (width - columns * cell) / 2;
  const top = (height - rows * cell) / 2;
  return Array.from({ length: count }, (_, n) => ({
    x: left + ((n % columns) + 0.5) * cell,
    y: top + (Math.floor(n / columns) + 0.5) * cell,
    side: cell * 0.7,
  }));
}

export function stillSpots(count: number, area: Area, columns: number, share: number): Spot[] {
  const whole = shortSide(area);
  const middle = middleOf(area);
  const cell = whole / columns;
  return Array.from({ length: count }, (_, n) => ({
    x: middle.x - whole / 2 + ((n % columns) + 0.5) * cell,
    y: middle.y - whole / 2 + (Math.floor(n / columns) + 0.5) * cell,
    side: cell * share,
  }));
}

export function pushedOut<T extends Point>(spot: T, middle: Point, radius: number): T {
  const across = spot.x - middle.x;
  const isCentred = across === 0 && spot.y === middle.y;
  const down = isCentred ? 1 : spot.y - middle.y;
  const away = Math.hypot(across, down);
  const stretch = Math.hypot(away, radius) / away;
  return { ...spot, x: middle.x + across * stretch, y: middle.y + down * stretch };
}

export function apart(spots: Spot[], rounds: number): Spot[] {
  if (rounds === 0) return spots;
  const moved = spots.map((spot) => {
    let [x, y] = [spot.x, spot.y];
    for (const other of spots) {
      const [across, down] = [spot.x - other.x, spot.y - other.y];
      const away = Math.hypot(across, down);
      const room = (spot.side + other.side) * 0.56;
      if (away === 0 || away >= room) continue;
      x += ((across / away) * (room - away)) / 2;
      y += ((down / away) * (room - away)) / 2;
    }
    return { ...spot, x, y };
  });
  return apart(moved, rounds - 1);
}

export function fieldSpots(count: number, area: Area, hole: Area, turn: number): Spot[] {
  const middle = middleOf(area);
  const [across, down] = [hole.width / 2, hole.height / 2];
  const reach = Math.max(1.25, Math.hypot(middle.x / across, middle.y / down) * 0.94);
  const each = (reach ** 2 - 1) / count;
  const side = Math.min(44, Math.max(13, Math.sqrt(each * across * down) * 1.1));
  return Array.from({ length: count }, (_, n) => {
    const away = Math.sqrt(1 + (n + 0.5) * each);
    const angle = n * GOLDEN_ANGLE + turn;
    const [right, below] = [Math.cos(angle), Math.sin(angle)];
    const squared = away * (right ** 4 + below ** 4) ** -0.25;
    return {
      x: middle.x + right * across * squared,
      y: middle.y + below * down * squared,
      side,
    };
  });
}

function onEdge(along: number, inset: number, { width, height }: Area): Point {
  const across = width - 2 * inset;
  const down = height - 2 * inset;
  const round = 2 * (across + down);
  const at = ((along % round) + round) % round;
  if (at < across) return { x: inset + at, y: inset };
  if (at < across + down) return { x: inset + across, y: inset + at - across };
  if (at < 2 * across + down) return { x: inset + 2 * across + down - at, y: inset + down };
  return { x: inset, y: inset + round - at };
}

const lengthAt = (inset: number, { width, height }: Area) => 2 * (width + height - 4 * inset);

export function ringSpots(count: number, area: Area, side: number, travelled: number): Spot[] {
  const lanes = [side * 1.1, side * 2.6].map((inset) => ({ inset, round: lengthAt(inset, area) }));
  const [outer, inner] = lanes as [(typeof lanes)[0], (typeof lanes)[0]];
  const outside = Math.ceil((count * outer.round) / (outer.round + inner.round));
  return Array.from({ length: count }, (_, n) => {
    const isOutside = n < outside;
    const { inset, round } = isOutside ? outer : inner;
    const gap = round / (isOutside ? outside : count - outside);
    const along = isOutside ? n * gap + travelled : (n - outside) * gap - travelled;
    return { ...onEdge(along, inset, area), side: Math.min(side, gap * 0.84) };
  });
}

type Grid = { rows: number[]; side: number; across: number; down: number };

export function gridSpots({ rows, side, across, down }: Grid, middle: Point): Spot[] {
  return rows.flatMap((columns, row) =>
    Array.from({ length: columns }, (_, column) => ({
      x: middle.x + (column - (columns - 1) / 2) * across,
      y: middle.y + (row - (rows.length - 1) / 2) * down,
      side,
    })),
  );
}

export function rowsOf(count: number, most: number): number[] {
  const rows = Math.max(1, Math.ceil(count / most));
  return Array.from({ length: rows }, (_, row) =>
    row < count % rows || count % rows === 0 ? Math.ceil(count / rows) : Math.floor(count / rows),
  );
}
