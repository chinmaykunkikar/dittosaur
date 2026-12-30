import type { Item } from "@/lib/search/stock";
import type { Entrance } from "./entrance";
import { indexUnder, layOutWall, type WallLayout } from "./layout";
import {
  aimLens,
  easeLens,
  edgeOf,
  frameMatch,
  type Lens,
  type Placed,
  paintLens,
  restingLens,
  sizeLens,
} from "./lens";
import type { Thumbs } from "./thumbs";

const MOST_PIXELS = 16_000_000;
const MANY_FLYING = 500;
const BLANK_UNDER_TILES = 22;

export type WallParts = {
  scroll: HTMLElement;
  grid: HTMLCanvasElement;
  lit: [HTMLCanvasElement, HTMLCanvasElement];
  ring: HTMLElement;
  lens: HTMLElement;
  glass: HTMLCanvasElement;
};

type Options = {
  parts: WallParts;
  items: Item[];
  calm: boolean;
  onHover: (item: Item | null) => void;
};

type Arrival = {
  stage: HTMLCanvasElement;
  entrance: Entrance;
  startedAt: number;
};

function clearStage(stage: HTMLCanvasElement, pen: CanvasRenderingContext2D): void {
  const sharpness = Math.min(2, window.devicePixelRatio);
  const { clientWidth, clientHeight } = stage;
  const width = Math.round(clientWidth * sharpness);
  const height = Math.round(clientHeight * sharpness);
  if (stage.width !== width) stage.width = width;
  if (stage.height !== height) stage.height = height;
  pen.setTransform(sharpness, 0, 0, sharpness, 0, 0);
  pen.imageSmoothingQuality = "high";
  pen.clearRect(0, 0, clientWidth, clientHeight);
}

export type Place = { pointer: { x: number; y: number } | null; item: Item | null };

export class Wall {
  layout: WallLayout;
  private readonly parts: WallParts;
  private readonly items: Item[];
  private readonly calm: boolean;
  private readonly onHover: Options["onHover"];
  private readonly ink: string;
  private readonly paper: string;
  private readonly theirs: string;
  private thumbs: Thumbs | null = null;
  private keep: Set<Item> | null = null;
  private marked: Item | null = null;
  private lens: Lens = restingLens();
  private covered = 0;
  private pointer: Place["pointer"] = null;
  private seenFrom: number;
  private frame = 0;
  private last = 0;
  private entering = 0;
  private stage: HTMLCanvasElement | null = null;

  constructor({ parts, items, calm, onHover }: Options) {
    this.parts = parts;
    this.items = items;
    this.calm = calm;
    this.onHover = onHover;
    const style = getComputedStyle(document.documentElement);
    this.ink = style.getPropertyValue("--color-text").trim();
    this.paper = style.getPropertyValue("--color-surface").trim();
    this.theirs = style.getPropertyValue("--color-theirs").trim();
    this.seenFrom = parts.scroll.scrollTop;
    this.layout = this.resize();
  }

  destroy(): void {
    this.land();
    this.lookAway();
    cancelAnimationFrame(this.frame);
  }

  resize(): WallLayout {
    const { scroll, grid, lit, glass } = this.parts;
    this.layout = layOutWall(this.items, scroll.clientWidth, scroll.clientHeight);
    const area = this.layout.width * this.layout.height;
    const sharpness = Math.min(2, window.devicePixelRatio, Math.sqrt(MOST_PIXELS / area));
    for (const canvas of [grid, ...lit]) {
      canvas.width = Math.round(this.layout.width * sharpness);
      canvas.height = Math.round(this.layout.height * sharpness);
      canvas.style.width = `${this.layout.width}px`;
      canvas.style.height = `${this.layout.height}px`;
    }
    sizeLens(glass, this.layout);
    this.paint();
    this.light(this.keep);
    this.mark(this.marked);
    return this.layout;
  }

  show(thumbs: Thumbs): void {
    this.thumbs = thumbs;
    this.paint();
    this.light(this.keep);
  }

  private stamp(
    pen: CanvasRenderingContext2D,
    index: number,
    { x, y, size }: Placed,
    stamp = this.thumbs?.stamp,
  ): void {
    const item = this.items[index];
    if (!item || !stamp) return;
    if (item.pale) {
      pen.fillStyle = this.ink;
      pen.fillRect(x - size / 2, y - size / 2, size, size);
    }
    stamp(pen, item.id, x, y, item.pale ? size * 0.78 : size);
  }

  private paint(): void {
    const { grid } = this.parts;
    const pen = grid.getContext("2d");
    if (!pen) return;
    const { layout } = this;
    const sharpness = grid.width / layout.width;
    pen.setTransform(sharpness, 0, 0, sharpness, 0, 0);
    pen.imageSmoothingQuality = "high";
    pen.clearRect(0, 0, layout.width, layout.height);
    for (let i = 0; i < this.items.length; i++) this.stamp(pen, i, this.restOf(i));
  }

  private restOf(index: number): Placed {
    const { x, y, size } = this.layout;
    return { x: x[index] ?? 0, y: y[index] ?? 0, size };
  }

  arrive({ stage, entrance, startedAt }: Arrival): void {
    this.land();
    const pen = stage.getContext("2d");
    const isOver = performance.now() - startedAt >= entrance.lasts;
    if (!pen || !this.thumbs || this.calm || isOver) return;
    this.stage = stage;
    this.parts.grid.dataset.away = "true";
    window.addEventListener("click", this.land, true);
    window.addEventListener("keydown", this.land, true);
    const isCrowd = this.items.length > MANY_FLYING;
    const stamp = isCrowd ? this.thumbs.smallStamp() : this.thumbs.stamp;
    const step = (time: number) => {
      const now = Math.max(0, time - startedAt);
      if (now >= entrance.lasts) {
        this.land();
        return;
      }
      clearStage(stage, pen);
      this.paintArrival(pen, stage, entrance, now, stamp);
      this.entering = requestAnimationFrame(step);
    };
    this.entering = requestAnimationFrame(step);
  }

  private paintArrival(
    pen: CanvasRenderingContext2D,
    stage: HTMLCanvasElement,
    { poseOf }: Entrance,
    now: number,
    stamp: Thumbs["stamp"],
  ): void {
    const from = stage.getBoundingClientRect();
    const grid = this.parts.grid.getBoundingClientRect();
    const [left, top] = [grid.left - from.left, grid.top - from.top];
    for (let i = 0; i < this.items.length; i++) {
      const { x, y, size } = this.restOf(i);
      const pose = poseOf(i, { x: x + left, y: y + top, size }, now);
      if (!pose || pose.y - pose.size > from.height) continue;
      pen.globalAlpha = pose.alpha;
      this.stamp(pen, i, pose, stamp);
    }
    pen.globalAlpha = 1;
  }

  readonly land = (): void => {
    const { stage } = this;
    if (!stage) return;
    this.stage = null;
    cancelAnimationFrame(this.entering);
    window.removeEventListener("click", this.land, true);
    window.removeEventListener("keydown", this.land, true);
    stage.width = 0;
    this.parts.grid.dataset.away = "false";
    if (this.pointer) this.point(this.pointer.x, this.pointer.y);
  };

  light(keep: Set<Item> | null): void {
    const { grid, lit } = this.parts;
    if (keep) this.land();
    if (!this.stage) delete grid.dataset.away;
    this.keep = keep;
    const [current, spare] = lit;
    spare.dataset.state = "";
    current.dataset.state = "leaving";
    grid.dataset.dim = String(keep !== null);
    const pen = spare.getContext("2d");
    if (!keep || !pen || grid.width === 0 || grid.height === 0) return;
    const { layout } = this;
    const sharpness = grid.width / layout.width;
    const [width, height] = [layout.stepX * sharpness, layout.stepY * sharpness];
    pen.clearRect(0, 0, spare.width, spare.height);
    pen.save();
    pen.beginPath();
    for (const { index } of keep) {
      const x = Math.round((layout.x[index] ?? 0) * sharpness - width / 2);
      const y = Math.round((layout.y[index] ?? 0) * sharpness - height / 2);
      pen.rect(x, y, Math.ceil(width), Math.ceil(height));
    }
    pen.clip();
    pen.drawImage(grid, 0, 0);
    pen.restore();
    pen.setTransform(sharpness, 0, 0, sharpness, 0, 0);
    for (const { index } of keep) frameMatch(pen, this.theirs, this.restOf(index));
    pen.resetTransform();
    spare.dataset.state = "on";
    this.parts.lit = [spare, current];
  }

  mark(item: Item | null): void {
    this.marked = item;
    const { ring } = this.parts;
    ring.hidden = item === null;
    if (!item) return;
    const { x, y } = this.restOf(item.index);
    const side = Math.min(this.layout.stepX, this.layout.stepY) + 4;
    ring.style.width = `${side}px`;
    ring.style.height = `${side}px`;
    ring.style.transform = `translate(${x - side / 2}px,${y - side / 2}px)`;
  }

  get hovered(): Item | null {
    return this.items[this.lens.index] ?? null;
  }

  get place(): Place {
    return { pointer: this.pointer, item: this.hovered };
  }

  resume({ pointer, item }: Place): void {
    if (pointer) this.point(pointer.x, pointer.y);
    const same = !pointer && item && this.items.find(({ id }) => id === item.id);
    if (same) this.goTo(same);
  }

  itemAt(clientX: number, clientY: number): Item | null {
    const box = this.parts.grid.getBoundingClientRect();
    return this.items[indexUnder(this.layout, clientX - box.left, clientY - box.top)] ?? null;
  }

  get area(): DOMRect {
    return this.parts.scroll.getBoundingClientRect();
  }

  private get seen(): { top: number; bottom: number } {
    const { scrollTop, clientHeight } = this.parts.scroll;
    const top = scrollTop + Math.max(0, this.covered - BLANK_UNDER_TILES);
    return { top, bottom: scrollTop + clientHeight };
  }

  boxOf(item: Item): DOMRect {
    const { left, top } = this.parts.grid.getBoundingClientRect();
    const { toX, toY } = aimLens(this.layout, restingLens(), item.index, this.seen);
    const half = edgeOf(this.layout);
    return new DOMRect(left + toX - half, top + toY - half, half * 2, half * 2);
  }

  liftAbove(item: Item, edge: number): void {
    const { scroll, grid } = this.parts;
    const lowest = this.restOf(item.index).y + edgeOf(this.layout);
    const over = grid.getBoundingClientRect().top + lowest - edge;
    if (over > 0) scroll.scrollTop += over;
  }

  point(clientX: number, clientY: number): void {
    this.pointer = { x: clientX, y: clientY };
    if (this.stage) return;
    const item = this.itemAt(clientX, clientY);
    if (!item) {
      this.lookAway();
      return;
    }
    this.look(item);
  }

  scrolled(): void {
    const moved = this.parts.scroll.scrollTop - this.seenFrom;
    this.seenFrom += moved;
    if (!this.pointer) {
      this.lookAway();
      return;
    }
    this.lens = { ...this.lens, y: this.lens.y + moved };
    this.point(this.pointer.x, this.pointer.y);
  }

  goTo(item: Item): void {
    this.land();
    const { scroll } = this.parts;
    const { y } = this.restOf(item.index);
    this.pointer = null;
    const above = y < scroll.scrollTop + 30;
    const below = y > scroll.scrollTop + scroll.clientHeight - 30;
    if (above || below) scroll.scrollTop = y - scroll.clientHeight / 2;
    requestAnimationFrame(() => this.look(item));
  }

  lookAway(): void {
    this.pointer = null;
    if (!this.lens.on) return;
    this.lens = { ...this.lens, on: false, index: -1 };
    this.onHover(null);
    this.stir();
  }

  cover(height: number): void {
    this.covered = height;
    if (this.hovered) this.look(this.hovered);
  }

  private look(item: Item): void {
    if (this.lens.index !== item.index) this.onHover(item);
    this.lens = aimLens(this.layout, this.lens, item.index, this.seen);
    this.stir();
  }

  private stir(): void {
    if (this.frame) return;
    this.last = 0;
    this.frame = requestAnimationFrame(this.swell);
  }

  private readonly swell = (time: number): void => {
    const passed = this.last ? Math.min(50, time - this.last) : 16;
    this.last = time;
    const { lens, still } = easeLens(this.lens, passed, this.calm);
    this.lens = lens;
    this.parts.lens.dataset.on = String(lens.grow > 0);
    if (lens.grow > 0) {
      const scrolled = this.parts.scroll.scrollTop;
      paintLens(this.layout, lens, {
        canvas: this.parts.glass,
        scrolled,
        hidden: this.covered > 0 ? scrolled + this.covered : 0,
        ink: this.ink,
        paper: this.paper,
        theirs: this.theirs,
        marked: this.marked?.index ?? null,
        faded: (i) => this.keep !== null && !this.keep.has(this.items[i] as Item),
        lit: (i) => this.keep?.has(this.items[i] as Item) ?? false,
        stamp: (pen, i, at) => this.stamp(pen, i, at),
      });
    }
    this.frame = still ? 0 : requestAnimationFrame(this.swell);
  };
}
