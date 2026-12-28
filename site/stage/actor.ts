import { chance, type Point } from "./places";
import type { Colour, Target } from "./scenes";

const FADE = 12;
const MIX = 4.5;

export class Spring {
  at = 0;
  speed = 0;

  put(at: number): void {
    this.at = at;
    this.speed = 0;
  }

  step(to: number, pace: number, seconds: number): boolean {
    const off = this.at - to;
    const push = (this.speed + pace * off) * seconds;
    const left = Math.exp(-pace * seconds);
    this.at = to + (off + push) * left;
    this.speed = (this.speed - pace * push) * left;
    return Math.abs(this.at - to) > 0.004 || Math.abs(this.speed) > 0.05;
  }
}

export class Actor {
  readonly x = new Spring();
  readonly y = new Spring();
  readonly side = new Spring();
  readonly alpha = new Spring();
  readonly tiled = new Spring();
  readonly depth: number;
  target: Target | null = null;
  tile = { side: 0, colour: "" };
  colour: Colour = "own";
  before: Colour = "own";
  mix = 1;
  private readonly pace: number;
  private readonly lag: number;
  private waiting: { target: Target; left: number } | null = null;

  constructor(seed: number) {
    this.pace = 8.5 + chance(seed + 500) * 5;
    this.lag = chance(seed) * 0.05;
    this.depth = 0.35 + chance(seed) * 0.9;
  }

  cue(target: Target, middle: Point): void {
    const away = Math.hypot(this.x.at - middle.x, this.y.at - middle.y);
    this.cueIn(target, Math.min(0.16, away * 0.00018 + this.lag));
  }

  cueIn(target: Target, left: number): void {
    this.waiting = { target, left };
  }

  aim(target: Target): void {
    if (this.waiting) this.waiting = { ...this.waiting, target };
    else this.take(target);
  }

  jump(target: Target): void {
    this.waiting = null;
    this.take(target);
    this.mix = 1;
    this.x.put(target.x);
    this.y.put(target.y);
    this.side.put(target.side);
    this.tiled.put(target.tile ? 1 : 0);
  }

  leave(): void {
    this.waiting = null;
    if (this.target) this.take({ ...this.target, alpha: 0, caption: undefined });
  }

  nudge({ x, y }: Point): void {
    this.x.speed += x;
    this.y.speed += y;
  }

  offBy(): number {
    if (!this.target || this.waiting) return Number.POSITIVE_INFINITY;
    const { x, y, side } = this.target;
    return Math.max(Math.hypot(this.x.at - x, this.y.at - y), Math.abs(this.side.at - side) * 0.7);
  }

  step(seconds: number): boolean {
    if (this.waiting) {
      const left = this.waiting.left - seconds;
      if (left <= 0) {
        this.take(this.waiting.target);
        this.waiting = null;
      } else this.waiting = { ...this.waiting, left };
    }
    const { target, pace } = this;
    if (!target) return this.waiting !== null;
    this.mix = Math.min(1, this.mix + seconds * MIX);
    const moves = [
      this.x.step(target.x, pace, seconds) && Math.abs(this.x.at - target.x) > 0.05,
      this.y.step(target.y, pace, seconds) && Math.abs(this.y.at - target.y) > 0.05,
      this.side.step(target.side, pace, seconds) && Math.abs(this.side.at - target.side) > 0.05,
      this.alpha.step(target.alpha, FADE, seconds),
      this.tiled.step(target.tile ? 1 : 0, FADE, seconds),
    ];
    return this.waiting !== null || this.mix < 1 || moves.includes(true);
  }

  private take(target: Target): void {
    if (target.colour !== this.colour) {
      this.before = this.colour;
      this.colour = target.colour;
      this.mix = 0;
    }
    if (target.tile) this.tile = target.tile;
    this.target = target;
  }
}
