import { BODY, DINOSAUR, LEGS } from "@/components/Mark";
import { type Area, middleOf, type Point, shortSide } from "./places";

const SHEET = 420;
const LOGO = { width: 116, left: 3, middle: { x: 61, y: 51.5 }, share: 0.94 };
const EYES = [103, 19];
const EYE_DOWN = 19;
const COLUMN = 70;

export type Shape = "laptop" | "prompt" | "question" | "dinosaur";
export type Look = Record<"ink" | "paper" | "yours" | "theirs" | "font", string> & {
  lights: string[];
};
type Pen = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Draw = (pen: Pen, look: Look) => void;

export const logoScale = (side: number) => (side * LOGO.share) / LOGO.width;

function centreLogo(pen: Pen, middle: Point, side: number): void {
  const scale = logoScale(side);
  pen.translate(middle.x - LOGO.middle.x * scale, middle.y - LOGO.middle.y * scale);
  pen.scale(scale, scale);
}

export function drawLogo(pen: Pen, look: Look, middle: Point, side: number): void {
  pen.save();
  centreLogo(pen, middle, side);
  pen.fillStyle = look.theirs;
  pen.fill(new Path2D(DINOSAUR));
  pen.save();
  pen.transform(-1, 0, 0, 1, LOGO.middle.x * 2, 0);
  pen.fillStyle = look.yours;
  pen.fill(new Path2D(DINOSAUR));
  pen.restore();
  pen.fillStyle = look.ink;
  pen.fill(new Path2D(BODY));
  pen.fill(new Path2D(LEGS));
  pen.restore();
}

export function drawEyes(pen: Pen, middle: Point, side: number, radius = 4): void {
  pen.save();
  centreLogo(pen, middle, side);
  for (const x of EYES) {
    pen.beginPath();
    pen.arc(x, EYE_DOWN, radius, 0, Math.PI * 2);
    pen.fill();
  }
  pen.restore();
}

const SHAPES: Record<Exclude<Shape, "laptop">, Draw> = {
  prompt(pen, { yours, paper }) {
    pen.strokeStyle = yours;
    pen.lineWidth = SHEET * 0.13;
    pen.beginPath();
    pen.moveTo(SHEET * 0.12, SHEET * 0.24);
    pen.lineTo(SHEET * 0.42, SHEET * 0.5);
    pen.lineTo(SHEET * 0.12, SHEET * 0.76);
    pen.stroke();
    pen.fillStyle = paper;
    pen.fillRect(SHEET * 0.52, SHEET * 0.69, SHEET * 0.38, SHEET * 0.12);
  },
  question(pen, { theirs, font }) {
    pen.fillStyle = theirs;
    pen.font = `700 ${SHEET * 0.98}px ${font}`;
    pen.textAlign = "center";
    const { actualBoundingBoxAscent: up, actualBoundingBoxDescent: down } = pen.measureText("?");
    pen.fillText("?", SHEET / 2, SHEET / 2 + (up - down) / 2);
  },
  dinosaur(pen, look) {
    const middle = { x: SHEET / 2, y: SHEET / 2 };
    drawLogo(pen, look, middle, SHEET);
    pen.globalCompositeOperation = "destination-out";
    drawEyes(pen, middle, SHEET, 7);
  },
};

export type Tile = Point & { colour: string };
export type Mosaic = { side: number; tiles: Tile[]; lights?: Tile[] };

const LAPTOP = [
  "   #####################   ",
  "   #                   #   ",
  "   #                   #   ",
  "   #                   #   ",
  "   #     012oooooo     #   ",
  "   #     ooooooooo     #   ",
  "   #     ooooooooo     #   ",
  "   #     ooooooooo     #   ",
  "   #     ooooooooo     #   ",
  "   #                   #   ",
  "   #                   #   ",
  "   #                   #   ",
  "   #####################   ",
  "                           ",
  "###########################",
  "###########################",
  "###########################",
];

export function laptopOf({ ink, theirs, lights }: Look, area: Area): Mosaic {
  const columns = LAPTOP[0]?.length ?? 1;
  const side = Math.min(area.width / (columns + 1.5), area.height / (LAPTOP.length + 1.5));
  const middle = middleOf(area);
  const tilesOf = (sign: string, colour: string): Tile[] =>
    LAPTOP.flatMap((line, row) =>
      [...line].flatMap((cell, column) =>
        cell === sign
          ? {
              x: middle.x + (column - (columns - 1) / 2) * side,
              y: middle.y + (row - (LAPTOP.length - 1) / 2) * side,
              colour,
            }
          : [],
      ),
    );
  return {
    side,
    tiles: [...tilesOf("#", ink), ...tilesOf("o", theirs)],
    lights: lights.flatMap((colour, n) => tilesOf(String(n), colour)),
  };
}

function tilesAt(px: Uint8ClampedArray, step: number): Tile[] {
  const across = Math.floor(SHEET / step);
  return Array.from({ length: across * across }, (_, n) => ({
    x: ((n % across) + 0.5) * step,
    y: (Math.floor(n / across) + 0.5) * step,
  })).flatMap(({ x, y }) => {
    const at = (Math.floor(y) * SHEET + Math.floor(x)) * 4;
    if ((px[at + 3] ?? 0) <= 120) return [];
    return [{ x, y, colour: `rgb(${px[at]}, ${px[at + 1]}, ${px[at + 2]})` }];
  });
}

export function mosaicOf(shape: Shape, look: Look, count: number, area: Area): Mosaic {
  if (shape === "laptop") return laptopOf(look, area);
  const pen = new OffscreenCanvas(SHEET, SHEET).getContext("2d", { willReadFrequently: true });
  if (!pen) return { side: 0, tiles: [] };
  SHAPES[shape](pen, look);
  const { data } = pen.getImageData(0, 0, SHEET, SHEET);
  let [small, large] = [6, 70];
  for (let round = 0; round < 18; round++) {
    const step = (small + large) / 2;
    if (tilesAt(data, step).length > count) small = step;
    else large = step;
  }
  const scale = shortSide(area) / SHEET;
  const middle = middleOf(area);
  return {
    side: large * scale,
    tiles: tilesAt(data, large).map(({ x, y, colour }) => ({
      x: middle.x + (x - SHEET / 2) * scale,
      y: middle.y + (y - SHEET / 2) * scale,
      colour,
    })),
  };
}

export function seatsFor(from: Point[], { tiles }: Mosaic): Tile[] {
  const inColumns = (a: Point, b: Point) =>
    Math.round(a.x / COLUMN) - Math.round(b.x / COLUMN) || a.y - b.y;
  const seats = tiles.toSorted(inColumns);
  const order = from.map((point, n) => ({ ...point, n })).toSorted(inColumns);
  const seatOf = new Map(
    order.map(({ n }, place) => [n, seats[Math.floor((place * seats.length) / from.length)]]),
  );
  return from.map((_, n) => seatOf.get(n) ?? { x: 0, y: 0, colour: "" });
}
