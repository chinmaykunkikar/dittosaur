import { inOut, out, part } from "@/lib/motion";
import type { Placed } from "./lens";

export type Pose = Placed & { alpha: number };

export type Entrance = {
  lasts: number;
  poseOf: (index: number, rest: Placed, now: number) => Pose | null;
  under?: (pen: CanvasRenderingContext2D, now: number) => void;
};

const SWEEP = 900;
const FALL = 480;
const HEIGHT = 130;
const SQUASH = 0.16;

export const WAVE_MS = SWEEP + FALL;

const between = (from: number, to: number, t: number) => from + (to - from) * t;
const hump = (t: number) => Math.sin(Math.PI * t);

export function wave(width: number, height: number): Entrance {
  return {
    lasts: WAVE_MS,
    poseOf(_index, rest, now) {
      const along = Math.min(1, (rest.x / width) * 0.62 + (rest.y / height) * 0.38);
      const t = part(now, along * SWEEP, FALL);
      if (t === 0) return null;
      const left = 1 - out(t);
      const landing = hump(part(t, 0.4, 0.6)) * SQUASH;
      return {
        x: rest.x,
        y: rest.y - left * HEIGHT,
        size: rest.size * (1 + left * 1.7 - landing),
        alpha: Math.min(1, t * 5),
      };
    },
  };
}

export type NameBox = { left: number; top: number; width: number; height: number; turn: number };

const LEAVING = 1100;
const FLIGHT = 1000;
const FLASH = 260;
const SMALL = 9;
const LIFT = 110;

export function outOfNames(names: (NameBox | null)[], colour: string): Entrance {
  return {
    lasts: LEAVING + FLIGHT,
    poseOf(index, rest, now) {
      const name = names[index];
      if (!name) return null;
      const t = part(now, name.turn * LEAVING, FLIGHT);
      if (t === 0) return null;
      const eased = inOut(t);
      return {
        x: between(name.left + SMALL, rest.x, eased),
        y: between(name.top + name.height / 2, rest.y, eased) - hump(eased) * LIFT,
        size: between(SMALL, rest.size, eased) * (1 + hump(eased) * 0.8),
        alpha: Math.min(1, t * 8),
      };
    },
    under(pen, now) {
      pen.fillStyle = colour;
      for (const name of names) {
        const t = name ? part(now, name.turn * LEAVING, FLASH) : 1;
        if (!name || t === 0 || t === 1) continue;
        pen.globalAlpha = 1 - t;
        pen.fillRect(name.left, name.top, name.width, name.height);
      }
      pen.globalAlpha = 1;
    },
  };
}
