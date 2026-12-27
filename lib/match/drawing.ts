import { type Kind, kindOf } from "./kind";
import { withNamespace } from "./namespace";
import { iconsIn } from "./parts";
import { type Box, type Raster, touchesEdge } from "./raster";
import { type Scene, sceneOf } from "./scene";
import { readShapes, type Shape } from "./shape";

export const SIDE = 96;
export const PARTS_SIDE = 640;
const INK = "#18181b";
const PALE = 0.86;
const DARK = 24;
const WHITE = 255;

export type Drawing = {
  width: number;
  height: number;
  shapes: Shape[];
  solid: boolean;
  pale: boolean;
  kind: Kind;
  scene: Scene | null;
  isCutOff: boolean;
};

export type Part = { box: Box; drawing: Drawing };

type Given = { width: number; height: number; svg: string | null; pasted: boolean };

export function inkedSvg(svg: string): string {
  return withNamespace(svg)
    .replace(/(xmlns(?::\w+)?)="(?!https?:)[^"]*"/g, '$1="http://ns.invalid/x"')
    .replace(/var\(--[\w-]+,([^()]+|[^()]*\([^()]*\))\)/g, "$1")
    .replace(/var\(--[\w-]+\)/g, INK)
    .replaceAll("currentColor", INK);
}

export function readDrawing(px: Uint8ClampedArray, given: Given): Drawing {
  const { width, height, svg, pasted } = given;
  const longest = Math.max(width, height);
  let covered = 0;
  for (let i = 3; i < px.length; i += 4) covered += (px[i] ?? 0) / 255;
  const area = (SIDE * width * SIDE * height) / (longest * longest);
  const solid = covered > area * 0.95;
  const raster = { px, width: SIDE, height: SIDE };
  const shapes = readShapes(raster, pasted);
  const pale = !solid && (shapes[0]?.light ?? 0) > PALE;
  const kind = kindOf({ raster, width, height, solid, svg, pasted });
  const scene = sceneOf(raster, width, height, pale ? DARK : WHITE);
  const isCutOff = pasted && svg === null && touchesEdge(raster);
  return { width, height, shapes, solid, pale, kind, scene, isCutOff };
}

export function partsIn(raster: Raster, width: number): Box[] {
  const scale = width / raster.width;
  return iconsIn(raster).map((small) => ({
    x: Math.floor(small.x * scale),
    y: Math.floor(small.y * scale),
    width: Math.floor(small.width * scale),
    height: Math.floor(small.height * scale),
  }));
}
