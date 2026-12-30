import { readFile, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, resolve, sep } from "node:path";
import type { Db } from "@/lib/db/client";
import type { Source } from "@/lib/db/schema";
import { isAllowedExt } from "@/lib/match/ext";
import { MAX_MATCH_BYTES, PictureProblem, rankMatches } from "@/lib/match/find";
import { svgIn } from "@/lib/search/picture";
import { err, ok } from "./envelope";
import { realpathOrSelf } from "./repo";
import { findByName, withContext } from "./similar";

const DRAWN_AS = ".svg";

type Input = { path?: string; svg?: string; name?: string; topN?: number };

export async function findSimilarAsset(db: Db, source: Source, input: Input) {
  const { path, svg, name } = input;
  const topN = clamp(input.topN ?? 10, 1, 50);
  if ([path, svg, name].filter((given) => given?.trim()).length !== 1) {
    return err(
      "invalid_input",
      "pass exactly one of path, svg or name",
      "path for a file, svg for SVG or JSX code, name to search by what it is called",
    );
  }
  if (path) return compareFile(db, source, path, topN);
  if (name) {
    const { found, hint } = await findByName(db, source, name, topN);
    return ok(withContext(db, source, found, hint));
  }
  const markup = svgIn(svg ?? "");
  if (!markup) {
    return err(
      "invalid_input",
      "svg holds no <svg> element",
      "pass everything from <svg to </svg>",
    );
  }
  return compare(db, source, Buffer.from(markup), DRAWN_AS, topN);
}

async function compareFile(db: Db, source: Source, path: string, topN: number) {
  const abs = safePath(path, source.root);
  if (!abs) {
    return err(
      "invalid_input",
      "path is not under an indexed source or the OS temp dir",
      "pass a file inside the repo or the OS temp dir",
    );
  }
  if (!isAllowedExt(abs)) {
    return err("unsupported", "unsupported file type", "supported: svg, png, jpg, jpeg, webp, gif");
  }
  const st = await stat(abs).catch(() => null);
  if (!st?.isFile()) {
    return err("invalid_input", "path is not a readable file", "pass an existing image file");
  }
  if (st.size > MAX_MATCH_BYTES) {
    return err(
      "invalid_input",
      `file exceeds ${MAX_MATCH_BYTES / 1024 / 1024} MB`,
      "pass a smaller file",
    );
  }
  return compare(db, source, await readFile(abs), basename(abs), topN);
}

async function compare(db: Db, source: Source, buf: Buffer, name: string, topN: number) {
  try {
    return ok(withContext(db, source, await rankMatches(db, source, buf, name, topN)));
  } catch (e) {
    if (e instanceof PictureProblem) return problem(e);
    throw e;
  }
}

function problem({ problem: code }: PictureProblem) {
  if (code === "empty-project") {
    return err("not_indexed", "the index has no images", "run `dittosaur index`, then retry");
  }
  const what = code === "blank" ? "the image is blank" : "the file could not be read as an image";
  return err("invalid_input", what, "check the file, or pass another one");
}

// realpath the input and the roots so a symlink under the repo pointing outside is
// rejected. A path outside the boundary returns null with the same message whether
// or not it exists (existence-indistinguishable).
function safePath(input: string, sourceRoot: string): string | null {
  // Both raw and realpathed roots, so a symlinked temp dir (macOS /var -> /private/var)
  // still matches an in-bounds file while a symlink escaping the root is caught.
  const allowed = [sourceRoot, tmpdir(), ...(process.platform === "win32" ? [] : ["/tmp"])];
  const roots = [...new Set(allowed.flatMap((root) => [root, realpathOrSelf(root)]))];
  const abs = resolve(input);
  if (!underAny(abs, roots)) return null; // lexically outside the boundary
  if (!underAny(realpathOrSelf(abs), roots)) return null; // symlink escapes the boundary
  return abs;
}

function underAny(p: string, roots: string[]): boolean {
  return roots.some((r) => p === r || p.startsWith(r + sep));
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, Math.round(n)));
}
