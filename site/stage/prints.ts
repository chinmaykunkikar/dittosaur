import { INK_SIDE, inkOf, printInk } from "@/lib/search/ink";
import { drawPlate, pictureAt, plateOf } from "@/site/demo/plate";
import type { Plate } from "@/site/demo/sample";
import type { Cast } from "./cast";
import type { Spot } from "./places";
import type { Colour, Ink } from "./scenes";
import type { Look } from "./shapes";
import { cellOf, SHEET } from "./sheet";

const MOST_KEPT = 60;
const SIDES = [256, 512, 1024];
export const GUEST = -1;
export const MARGIN = INK_SIDE / (INK_SIDE - 8);

type Print = { canvas: HTMLCanvasElement; plate: Plate; asked: Plate; side: number };
export type Wanted = { who: number; href: string; plate: Plate; side: number; ink: Ink };

const keyOf = (who: number, ink: Colour, href = "") => `${who}:${ink}:${href}`;
const isSame = (a: Plate, b: Plate) => a.x === b.x && a.y === b.y && a.side === b.side;

function blank(width: number, height = width): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function tint(canvas: HTMLCanvasElement, colour: string): void {
  const pen = canvas.getContext("2d");
  if (!pen) return;
  pen.globalCompositeOperation = "source-in";
  pen.fillStyle = colour;
  pen.fillRect(0, 0, canvas.width, canvas.height);
}

export class Prints {
  private readonly sheets = new Map<Colour, HTMLCanvasElement>();
  private readonly large = new Map<string, Print>();
  private readonly shaded: Map<number, number>;
  private queue: Wanted[] = [];
  private isBusy = false;

  constructor(
    private readonly sheet: ImageBitmap,
    private readonly cast: Cast,
    private readonly look: Look,
    private readonly onReady: () => void,
  ) {
    this.shaded = new Map(cast.shaded.map((id, n) => [cast.ids.indexOf(id), cast.ids.length + n]));
  }

  want(wanted: Wanted): void {
    const side = SIDES.find((size) => size >= wanted.side) ?? 1024;
    const kept = this.large.get(this.keyFor(wanted));
    if (kept && kept.side >= side && isSame(kept.asked, wanted.plate)) return;
    const isQueued = this.queue.some(
      (other) =>
        this.keyFor(other) === this.keyFor(wanted) &&
        other.side >= side &&
        isSame(other.plate, wanted.plate),
    );
    if (isQueued) return;
    this.queue = [...this.queue, { ...wanted, side }];
    void this.work();
  }

  stamp(pen: CanvasRenderingContext2D, who: number, colour: Colour, spot: Spot, href = ""): void {
    const print = colour === "own" ? undefined : this.large.get(keyOf(who, colour, href));
    if (print) {
      const { x, y, side } = print.plate;
      const drawn = side * spot.side;
      pen.drawImage(
        print.canvas,
        spot.x + (x - 0.5) * spot.side - drawn / 2,
        spot.y + (y - 0.5) * spot.side - drawn / 2,
        drawn,
        drawn,
      );
      return;
    }
    if (who !== GUEST) this.stampSmall(pen, who, colour, spot);
  }

  private stampSmall(
    pen: CanvasRenderingContext2D,
    who: number,
    colour: Colour,
    { x, y, side }: Spot,
  ): void {
    const { face, tile } = SHEET;
    const inset = (tile - face) / 2;
    const cell = cellOf(colour === "own" ? who : (this.shaded.get(who) ?? who));
    const from = [cell.x + inset, cell.y + inset, face, face] as const;
    pen.drawImage(this.sheetIn(colour), ...from, x - side / 2, y - side / 2, side, side);
  }

  sheetIn(colour: Colour): HTMLCanvasElement {
    const hit = this.sheets.get(colour);
    if (hit) return hit;
    const canvas = blank(this.sheet.width, this.sheet.height);
    canvas.getContext("2d")?.drawImage(this.sheet, 0, 0);
    if (colour !== "own") tint(canvas, this.look[colour]);
    this.sheets.set(colour, canvas);
    return canvas;
  }

  private keyFor({ who, ink, href }: Wanted): string {
    return keyOf(who, ink, who === GUEST ? href : "");
  }

  private async work(): Promise<void> {
    if (this.isBusy) return;
    this.isBusy = true;
    for (let next = this.queue[0]; next; next = this.queue[0]) {
      const print = await this.printed(next).catch(() => null);
      this.queue = this.queue.slice(1);
      if (!print) continue;
      const key = this.keyFor(next);
      this.large.delete(key);
      this.large.set(key, print);
      const [oldest] = this.large.keys();
      if (this.large.size > MOST_KEPT && oldest) this.large.delete(oldest);
      this.onReady();
    }
    this.isBusy = false;
  }

  private async printed({ who, href, plate, side, ink }: Wanted): Promise<Print> {
    if (this.shaded.has(who)) return this.printedShades({ who, href, plate, side, ink });
    const canvas = blank(side);
    const pen = canvas.getContext("2d");
    if (pen) drawPlate(pen, await pictureAt(href), plate, side);
    tint(canvas, this.look[ink]);
    return { canvas, plate, asked: plate, side };
  }

  private async printedShades({ who, href, plate, side, ink }: Wanted): Promise<Print> {
    const canvas = blank(INK_SIDE);
    printInk(canvas, await inkOf(href, this.cast.pale[who] ?? false), this.look[ink]);
    const box = await plateOf(href);
    return { canvas, plate: { ...box, side: box.side * MARGIN }, asked: plate, side };
  }
}
