import { out, part } from "@/lib/motion";
import type { Placed } from "./lens";

export type Pose = Placed & { alpha: number };

export type Entrance = {
  lasts: number;
  poseOf: (index: number, rest: Placed, now: number) => Pose | null;
};

const SWEEP = 900;
const FALL = 480;
const HEIGHT = 130;
const SQUASH = 0.16;

export const WAVE_MS = SWEEP + FALL;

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
