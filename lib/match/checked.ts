import type { Reach } from "@/lib/indexer/reach";

const PACKAGES_NAMED = 2;

const files = (n: number) => `${n.toLocaleString("en")} code ${n === 1 ? "file" : "files"}`;
const verb = (n: number, word: string) => (n === 1 ? `${word}s` : word);

export function uncheckedText(reach: Reach | null): string | null {
  if (!reach) return null;
  const { drawings, packages } = reach;
  const drawn = drawings > 0 ? [`${files(drawings)} ${verb(drawings, "draw")} SVGs in code`] : [];
  const imported = packages
    .slice(0, PACKAGES_NAMED)
    .map(({ name, files: n }) => `${files(n)} ${verb(n, "use")} ${name}`);
  const found = [...drawn, ...imported];
  if (found.length === 0) return null;
  const last = found.length > 1 ? ` and ${found.at(-1)}` : "";
  const list = `${(last ? found.slice(0, -1) : found).join(", ")}${last}`;
  return `${list}. Dittosaur can’t compare those.`;
}
