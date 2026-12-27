import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { EASE_IN_OUT, EASE_OUT_EXPO, EASE_OUT_QUART } from "@/lib/motion";
import { type Entrance, outOfNames, wave } from "@/lib/wall/entrance";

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

  it("flies every icon from its name to its place", () => {
    const names = rests.map((_, i) => ({
      left: 0,
      top: i * 16,
      width: 90,
      height: 16,
      turn: i / rests.length,
    }));
    expectToLand(outOfNames(names, "#00f"));
  });

  it("leaves out an icon that has no name on the page", () => {
    const { poseOf, lasts } = outOfNames([null], "#00f");
    expect(poseOf(0, { x: 0, y: 0, size: 10 }, lasts)).toBeNull();
  });
});
