import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { EASE_IN_OUT, EASE_OUT_EXPO, EASE_OUT_QUART } from "@/lib/motion";
import { type Arrival, CURTAIN_MS, type Stripe, stripeAt } from "@/lib/wall/curtain";
import { type Entrance, wave } from "@/lib/wall/entrance";

const theme = readFileSync(resolve(import.meta.dirname, "../app/theme.css"), "utf8");
const token = (name: string) => theme.match(new RegExp(`--${name}: ([^;]+);`))?.[1];

const rests = Array.from({ length: 200 }, (_, i) => ({
  x: 20 + (i % 20) * 40,
  y: 20 + Math.floor(i / 20) * 40,
  size: 26,
}));

function expectToLand({ lasts, poseOf }: Entrance) {
  rests.forEach((rest, i) => {
    const pose = poseOf(i, rest, lasts);
    expect(pose?.alpha).toBe(1);
    expect(pose?.x).toBeCloseTo(rest.x, 5);
    expect(pose?.y).toBeCloseTo(rest.y, 5);
    expect(pose?.size).toBeCloseTo(rest.size, 5);
  });
}

const wall = { width: 800, height: 400 };
const curtain = (arrival: Arrival, now: number): Stripe[] =>
  Array.from({ length: 300 }, (_, i) => stripeAt(i, 300, wall, arrival, now));

describe("the curtain in front of the colours", () => {
  it.each([null, 200])("ends with every colour in its place (hung at %s)", (hungAt) => {
    const arrival = { at: 1000, hungAt };
    for (const { h, dye, fold } of curtain(arrival, arrival.at + CURTAIN_MS)) {
      expect([h, dye, fold]).toEqual([wall.height, 1, 1]);
    }
  });

  it("starts with nothing in front of the icons", () => {
    expect(curtain({ at: 1000, hungAt: null }, 1000).every(({ h }) => h === 0)).toBe(true);
  });

  it("goes on from where it hung when the colours arrive", () => {
    const hangs = curtain({ at: 5000, hungAt: 200 }, 4999);
    const falls = curtain({ at: 5000, hungAt: 200 }, 5001);
    falls.forEach(({ h }, i) => {
      expect(Math.abs(h - (hangs[i]?.h ?? 0))).toBeLessThan(4);
    });
    expect(hangs.every(({ h, dye }) => h > 0 && dye === 0)).toBe(true);
  });

  it("covers the icons before the first colour folds away", () => {
    for (let now = 0; now <= CURTAIN_MS; now += 16) {
      for (const { h, fold } of curtain({ at: 0, hungAt: null }, now)) {
        if (fold > 0) expect(h).toBe(wall.height);
      }
    }
  });
});

describe("motion", () => {
  it("uses the same curves in scripts as in the stylesheet", () => {
    expect(token("ease-out-quart")).toBe(EASE_OUT_QUART);
    expect(token("ease-out-expo")).toBe(EASE_OUT_EXPO);
    expect(token("ease-in-out")).toBe(EASE_IN_OUT);
  });

  it("ends the first wave with every icon in its place", () => {
    expectToLand(wave(800, 400));
  });

  it("starts the first wave with an empty wall", () => {
    const { poseOf } = wave(800, 400);
    expect(rests.every((rest, i) => poseOf(i, rest, 0) === null)).toBe(true);
  });
});
