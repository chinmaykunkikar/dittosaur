import { shapeOf } from "./shape";
import type { KnownDrawing } from "./verdict";
import { meaningfulWords } from "./words";

const BATCH = 40;

export type KnownIcon = { name: string; words: string[]; tags: string[] };

export type KnownNames = [name: string, tags: string[]][];

export type Sheet = {
  side: number;
  across: number;
  drawings: number[];
  px: Uint8Array;
  width: number;
};

export function readKnownNames(icons: KnownNames): KnownIcon[] {
  return icons.map(([name, tags]) => ({
    name: name.replaceAll("-", " "),
    words: meaningfulWords(name),
    tags: [...new Set(tags.flatMap((tag) => (tag.includes(" ") ? [] : meaningfulWords(tag))))],
  }));
}

function pause(): Promise<void> {
  return new Promise((resume) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      resume();
    };
    port2.postMessage(null);
  });
}

export async function readKnownSheet(sheet: Sheet, icons: KnownIcon[]): Promise<KnownDrawing[]> {
  const { side, across, drawings, px, width } = sheet;
  const out: KnownDrawing[] = [];
  for (const [n, icon] of drawings.entries()) {
    if (n % BATCH === 0) await pause();
    const left = (n % across) * side;
    const top = Math.floor(n / across) * side;
    const cell = new Uint8ClampedArray(side * side * 4).fill(24);
    for (let i = 0; i < side * side; i++) {
      cell[i * 4 + 3] = px[(top + Math.floor(i / side)) * width + left + (i % side)] ?? 0;
    }
    const shape = shapeOf({ px: cell, width: side, height: side });
    const known = icons[icon];
    if (shape && known) out.push({ icon: known, shapes: [shape] });
  }
  return out;
}
