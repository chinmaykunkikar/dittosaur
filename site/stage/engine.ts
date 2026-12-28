import { token } from "@/lib/wall/token";
import { Actor, Spring } from "./actor";
import type { Cast } from "./cast";
import { channelsOf, lookOf } from "./look";
import { Pace } from "./pace";
import {
  type Easel,
  nearestTo,
  paintActor,
  paintCaption,
  paintEyes,
  paintLogo,
  paintTag,
} from "./paint";
import { type Area, middleOf, type Point, shortSide, stillSpots } from "./places";
import { GUEST, Prints } from "./prints";
import {
  guestStart,
  guestTarget,
  type Ink,
  placeScene,
  SCENES,
  type SceneName,
  type Setting,
  sceneOf,
  type Target,
  WHOLE,
} from "./scenes";
import { type Look, type Mosaic, mosaicOf, type Shape } from "./shapes";
import { SHEET } from "./sheet";
import { type Show, useShow } from "./show";

const SHARPEST = 2;
const LIVELY_SECONDS = 4;
const RESTS_AFTER = 1.2;
const SLOWEST_FRAME = 0.04;
const PANEL_PACE = 9;
const SOLID_AFTER = 0.62;
const LANDS_WITHIN = 4;
const SWAY = 0.02;
const MOST_SWAY = 60;
const COMPACT = "(width < 1001px)";

export type Parts = { place: HTMLElement; canvas: HTMLCanvasElement; sheet: ImageBitmap };

const fileOf = (id: number) => `/demo/files/${id}.svg`;
const idle = () => new Promise((resolve) => setTimeout(resolve, 60));

export class Engine {
  private readonly pen: CanvasRenderingContext2D | null;
  private readonly prints: Prints;
  private readonly look: Look;
  private readonly panels: Record<Ink | "sunken", number[]>;
  private readonly actors: Actor[];
  private readonly guest = new Actor(0);
  private readonly calm = matchMedia("(prefers-reduced-motion: reduce)");
  private readonly solid = new Spring();
  private readonly swaying = new Spring();
  private readonly mosaics = new Map<string, Mosaic>();
  private readonly mono = token("--font-mono");
  private readonly pace = new Pace();
  private scene: SceneName = "hero";
  private next: SceneName = "hero";
  private panel: number[];
  private area: Area = { width: 0, height: 0 };
  private sharpness = 1;
  private isCompact = false;
  private pointer: Point | null = null;
  private drift = 0;
  private lively = LIVELY_SECONDS;
  private inScene = 0;
  private hasLanded = false;
  private frame = 0;
  private last = 0;
  private isGone = false;
  private show: Show = useShow.getInitialState();

  constructor(
    private readonly parts: Parts,
    private readonly cast: Cast,
  ) {
    this.pen = parts.canvas.getContext("2d", { alpha: false });
    this.look = lookOf(parts.place);
    this.prints = new Prints(parts.sheet, cast, this.look, () => this.run());
    this.panels = {
      ink: channelsOf(this.look.ink),
      paper: channelsOf(this.look.paper),
      yours: channelsOf(this.look.yours),
      theirs: channelsOf(this.look.theirs),
      sunken: channelsOf(token("--color-sunken")),
    };
    this.panel = this.panels.sunken;
    this.actors = cast.ids.map((_, n) => new Actor(n));
  }

  open(scene: SceneName, show: Show): void {
    this.show = show;
    this.measure();
    this.startFromStill();
    this.scene = scene;
    this.next = scene;
    this.enter(0.25);
    void this.warm();
  }

  destroy(): void {
    this.isGone = true;
    cancelAnimationFrame(this.frame);
  }

  go(scene: SceneName): void {
    this.next = scene;
    this.wake();
  }

  goNow(scene: SceneName): void {
    this.next = scene;
    if (scene === this.scene) return;
    this.scene = scene;
    this.enter(0);
  }

  tell(show: Show): void {
    const isNewAnswer = show.turn !== this.show.turn || show.yours !== this.show.yours;
    this.show = show;
    if (isNewAnswer && this.scene === "hero") this.callGuest(0.3);
    this.aim();
    this.wake();
  }

  pointAt(pointer: Point | null): void {
    this.pointer = pointer;
    this.wake();
  }

  resize(): void {
    this.measure();
    this.aim();
    this.wake();
  }

  pairAt({ x, y }: Point): number | null {
    const near = this.cast.pairs.map((pair) => {
      const [first] = pair;
      const target = this.actors[this.cast.ids.indexOf(first ?? 0)]?.target;
      if (!target?.isFront) return Number.POSITIVE_INFINITY;
      return Math.hypot(target.x - x, target.y - y) / target.side;
    });
    const least = Math.min(...near);
    return least < 0.75 ? near.indexOf(least) : null;
  }

  wake(): void {
    this.lively = LIVELY_SECONDS;
    this.run();
  }

  private run(): void {
    if (this.frame || this.isGone) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.step);
  }

  private measure(): void {
    const { place, canvas } = this.parts;
    this.area = { width: place.clientWidth, height: place.clientHeight };
    this.isCompact = matchMedia(COMPACT).matches;
    this.sharpness = Math.min(SHARPEST, window.devicePixelRatio || 1);
    canvas.width = Math.round(this.area.width * this.sharpness);
    canvas.height = Math.round(this.area.height * this.sharpness);
  }

  private startFromStill(): void {
    const { columns, face, tile } = SHEET;
    const spots = stillSpots(this.actors.length, this.area, columns, face / tile);
    this.actors.forEach((actor, n) => {
      const spot = spots[n];
      if (spot) actor.jump({ ...spot, alpha: 1, colour: "own" });
      actor.alpha.put(1);
    });
  }

  private enter(late: number): void {
    this.inScene = 0;
    const middle = middleOf(this.area);
    const targets = this.targets();
    this.actors.forEach((actor, n) => {
      const target = targets[n];
      if (!target) return;
      if (this.calm.matches) {
        actor.jump(target);
        actor.alpha.put(0);
      } else if (late > 0) actor.cueIn(target, late);
      else actor.cue(target, middle);
    });
    if (this.scene === "hero") this.callGuest(late + 0.4);
    else this.guest.leave();
    this.wake();
  }

  private callGuest(late: number): void {
    const target = guestTarget(this.setting());
    if (!target) {
      this.guest.leave();
      return;
    }
    this.hasLanded = false;
    this.guest.jump(this.calm.matches ? target : guestStart(this.setting(), target));
    this.guest.alpha.put(0);
    if (!this.calm.matches) {
      this.guest.target = null;
      this.guest.cueIn(target, late);
    }
  }

  private setting(scene = this.scene): Setting {
    return {
      area: this.area,
      isCompact: this.isCompact,
      cast: this.cast,
      show: this.show,
      look: this.look,
      drift: this.drift,
      pointer: scene === this.scene ? this.pointer : null,
      from: this.actors.map(({ x, y }) => ({ x: x.at, y: y.at })),
      mosaic: (shape) => this.mosaicFor(shape),
    };
  }

  private mosaicFor(shape: Shape): Mosaic {
    const key = `${shape} ${this.area.width} ${this.area.height}`;
    const hit = this.mosaics.get(key);
    if (hit) return hit;
    const mosaic = mosaicOf(shape, this.look, this.actors.length, this.area);
    this.mosaics.set(key, mosaic);
    return mosaic;
  }

  private targets(): Target[] {
    const targets = placeScene(this.scene, this.setting());
    this.askForPrints(targets);
    return targets;
  }

  private aim(): void {
    const targets = this.targets();
    this.actors.forEach((actor, n) => {
      const target = targets[n];
      if (!target) return;
      if (this.calm.matches) actor.jump(target);
      else actor.aim(target);
    });
    const guest = this.scene === "hero" ? guestTarget(this.setting()) : null;
    if (guest) this.guest.aim(guest);
  }

  private askForPrints(targets: Target[]): void {
    targets.forEach((target, who) => {
      if (target.isFront) this.askForPrint(target, who, fileOf(this.cast.ids[who] ?? 0));
    });
    const { yours } = this.show;
    const guest = guestTarget(this.setting());
    if (yours && guest) this.askForPrint(guest, GUEST, yours.href);
  }

  private askForPrint({ side, plate = WHOLE, colour }: Target, who: number, href: string): void {
    if (colour === "own") return;
    this.prints.want({
      who,
      href,
      plate,
      ink: colour,
      side: side * plate.side * this.sharpness,
    });
  }

  private async warm(): Promise<void> {
    for (const scene of Object.keys(SCENES) as SceneName[]) {
      await idle();
      if (this.isGone) return;
      this.askForPrints(placeScene(scene, this.setting(scene)));
    }
    await idle();
    if (!this.isGone) this.prints.sheetIn("paper");
  }

  private readonly step = (now: number): void => {
    const seconds = Math.min(SLOWEST_FRAME, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    this.inScene += seconds;
    const isScrolling = this.pace.step(seconds, this.sectionHeight());
    const isBehind = this.pace.isTooFastToRead && this.next !== this.scene;
    if (!isBehind) this.goNow(this.next);
    const isAlive = sceneOf(this.scene).isAlive === true && this.passTime(seconds);
    if (isAlive) this.aim();
    const moving = [
      isAlive,
      isScrolling || isBehind,
      this.turnPanel(seconds),
      this.swayBy(seconds),
      this.fillIn(seconds),
      this.guest.step(seconds),
      ...this.actors.map((actor) => actor.step(seconds)),
    ];
    this.land();
    this.paint();
    this.frame = moving.includes(true) ? requestAnimationFrame(this.step) : 0;
  };

  private sectionHeight(): number {
    return window.innerHeight - (this.isCompact ? this.area.height : 0);
  }

  private passTime(seconds: number): boolean {
    this.lively = Math.max(0, this.lively - seconds);
    if (!this.calm.matches) this.drift += seconds * Math.min(1, this.lively / RESTS_AFTER);
    return this.lively > 0;
  }

  private turnPanel(seconds: number): boolean {
    const to = this.panels[sceneOf(this.scene).panel];
    const left = Math.exp(-seconds * PANEL_PACE);
    const isTurning = this.panel.some((value, n) => Math.abs(value - (to[n] ?? 0)) > 0.4);
    this.panel = isTurning
      ? this.panel.map((value, n) => (to[n] ?? 0) + (value - (to[n] ?? 0)) * left)
      : to;
    return isTurning;
  }

  private swayBy(seconds: number): boolean {
    const speed = this.calm.matches ? 0 : -this.pace.speed * SWAY;
    const to = Math.max(-MOST_SWAY, Math.min(MOST_SWAY, speed));
    return this.swaying.step(to, 10, seconds);
  }

  private fillIn(seconds: number): boolean {
    const isEnding = this.scene === "dinosaur";
    const isDue = isEnding && (this.calm.matches || this.inScene > SOLID_AFTER);
    return this.solid.step(isDue ? 1 : 0, 9, seconds) || (isEnding && !isDue);
  }

  private land(): void {
    if (this.hasLanded || this.calm.matches || this.scene !== "hero") return;
    if (!this.show.theirs || this.guest.offBy() > LANDS_WITHIN) return;
    this.hasLanded = true;
    const middle = middleOf(this.area);
    const force = shortSide(this.area) * 0.42;
    for (const actor of this.actors) {
      if (actor.target?.isFront) continue;
      const [x, y] = [actor.x.at - middle.x, actor.y.at - middle.y];
      const away = Math.hypot(x, y) || 1;
      const push = (force * shortSide(this.area)) / away;
      actor.nudge({ x: (x / away) * push, y: (y / away) * push });
    }
  }

  private easel(pen: CanvasRenderingContext2D): Easel {
    return {
      pen,
      prints: this.prints,
      look: this.look,
      mono: this.mono,
      area: this.area,
      isCompact: this.isCompact,
      pointer: this.pointer,
      sway: this.swaying.at,
      solid: Math.min(1, Math.max(0, this.solid.at)),
    };
  }

  private paint(): void {
    const { pen, area, actors, guest, sharpness } = this;
    if (!pen) return;
    const easel = this.easel(pen);
    pen.setTransform(sharpness, 0, 0, sharpness, 0, 0);
    pen.imageSmoothingQuality = "medium";
    pen.globalAlpha = 1;
    pen.fillStyle = `rgb(${this.panel.map(Math.round).join(" ")})`;
    pen.fillRect(0, 0, area.width, area.height);
    paintLogo(easel);
    actors.forEach((actor, who) => {
      if (!actor.target?.isFront) paintActor(easel, actor, who);
    });
    actors.forEach((actor, who) => {
      if (actor.target?.isFront) paintActor(easel, actor, who);
    });
    paintActor(easel, guest, GUEST, this.show.yours?.href);
    for (const actor of [...actors, guest]) paintCaption(easel, actor);
    paintEyes(easel);
    const nearest = nearestTo(easel, actors);
    const near = actors[nearest];
    if (near) paintTag(easel, near, this.cast.names[nearest] ?? "", this.scene === "prompt");
  }
}
