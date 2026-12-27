import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { repoRootOf } from "./repo";

type Markers = readonly [string, string];

const markersOf = (name: string): Markers => [`<!-- ${name}:start -->`, `<!-- ${name}:end -->`];

const OURS = markersOf("dittosaur");
const FROM_PIGMENTO = markersOf("pigmento");
const [START, END] = OURS;

const BLOCK = `${START}
## Icons and images (dittosaur)
Before adding or drawing an icon or image, call find_similar_asset on the dittosaur MCP server with its path, its SVG code or its name to check whether this repo already has one like it. Follow what say tells you: reuse that file if there is one, with the path in writeAs. If you do add the file, save it where ifNew says.

Before typing a colour value into code, call find_colour on the same server with the value and what it is for. Write the name in writeAs when there is one, the way the line in like does. Before you finish work that touched colours, run \`dittosaur check\` (\`npx -y dittosaur check\` where it isn't installed) and look at what it lists.
${END}`;

export function renderBlock(): string {
  return BLOCK;
}

// Idempotent: replace an existing marker block in place, else append. Re-running
// produces a byte-identical file.
export function upsertBlock(content: string): string {
  const updated = swapBlock(content, OURS, BLOCK);
  if (updated !== null) return swapBlock(updated, FROM_PIGMENTO, "") ?? updated;
  const renamed = swapBlock(content, FROM_PIGMENTO, BLOCK);
  if (renamed !== null) return renamed;
  const sep = content.length === 0 ? "" : content.endsWith("\n") ? "\n" : "\n\n";
  return `${content}${sep}${BLOCK}\n`;
}

function swapBlock(content: string, [start, end]: Markers, block: string): string | null {
  const s = content.indexOf(start);
  const e = content.indexOf(end);
  if (s === -1 || e < s) return null;
  return content.slice(0, s) + block + content.slice(e + end.length);
}

export function runInit(cwd: string = process.cwd()): { written: string[] } {
  const root = repoRootOf(cwd);
  const present = ["CLAUDE.md", "AGENTS.md"].map((f) => join(root, f)).filter((p) => existsSync(p));
  const targets = present.length > 0 ? present : [join(root, "AGENTS.md")];
  const written: string[] = [];
  for (const path of targets) {
    const cur = existsSync(path) ? readFileSync(path, "utf8") : "";
    const next = upsertBlock(cur);
    if (next !== cur) writeFileSync(path, next);
    written.push(path);
  }
  return { written };
}
