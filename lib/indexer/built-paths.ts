import { posix } from "node:path";
import type { CodeFile, UsageHit } from "./usage";

const IMAGE_ENDING = /^\.(svg|png|jpe?g|webp|gif)$/i;
const FOLDER = "([\\w@.~/-]*/)";
const FILLED_IN = new RegExp(`${FOLDER}([\\w.-]*)\\$\\{[^}]*\\}([^"'\`\\s)]*)`, "g");
const JOINED = new RegExp(
  `["'\`]${FOLDER}([\\w.-]*)["'\`]\\s*\\+(?:[^+;]*\\+\\s*["'\`]([^"'\`]*))?`,
  "g",
);
const ANY_FILE = new RegExp(`["'\`]${FOLDER}(?:\\*\\*/)?()\\*([^"'\`]*)["'\`]`, "g");
const WHOLE_FOLDER = /require\.context\(\s*["'`]([^"'`]+)["'`]/g;
const COMMENT = /^\s*(\/\/|\/?\*|<!--|#)/;
const FEWEST_FOLDERS = 2;
const LONGEST_LINE = 2000;
const HOLDS_CODE = /\.(tsx?|jsx?|mjs|cjs|vue|svelte|astro|html?|s[ac]ss|less|styl)$/i;

type Built = {
  folders: string[];
  start: string;
  ending: string | null;
  file: CodeFile;
  line: number;
};
type Image = { id: number; sourceId: number; relPath: string; name: string };

function foldersIn(text: string): string[] {
  const parts = text.split("/").filter((part) => part && !/^(\.+|[@~#]\w*)$/.test(part));
  return text.startsWith("//") || parts.includes("api") ? [] : parts;
}

type Found = Pick<Built, "folders" | "start" | "ending">;

function pathIn([, folder = "", start = "", rest = ""]: RegExpExecArray): Found[] {
  const folders = foldersIn(folder);
  const ending = IMAGE_ENDING.test(rest) ? rest.toLowerCase() : null;
  const isImage = ending !== null || rest.startsWith(".{");
  const isPlausible = isImage || (rest === "" && folders.length >= FEWEST_FOLDERS);
  return folders.length > 0 && isPlausible ? [{ folders, start, ending }] : [];
}

function readLine(text: string): Found[] {
  if (text.length > LONGEST_LINE) return [];
  const isWorthReading = text.includes("/") && /\$\{|\+|\*|require\.context/.test(text);
  if (!isWorthReading || COMMENT.test(text)) return [];
  const paths = [FILLED_IN, JOINED, ANY_FILE].flatMap((pattern) =>
    [...text.matchAll(pattern)].flatMap(pathIn),
  );
  const wholeFolders = [...text.matchAll(WHOLE_FOLDER)]
    .map(([, folder = ""]) => ({ folders: foldersIn(folder), start: "", ending: null }))
    .filter(({ folders }) => folders.length > 0);
  return [...paths, ...wholeFolders];
}

function leadsTo({ folders, start, ending }: Built, { relPath, name }: Image): boolean {
  const own = posix.dirname(relPath).split("/").slice(-folders.length);
  return (
    own.length === folders.length &&
    folders.every((folder, i) => folder === own[i]) &&
    name.startsWith(start) &&
    (!ending || name.toLowerCase().endsWith(ending))
  );
}

export function createBuiltPaths() {
  const built: Built[] = [];
  return {
    read(file: CodeFile): void {
      if (!HOLDS_CODE.test(file.relPath)) return;
      for (const [i, text] of file.lines.entries()) {
        for (const found of readLine(text)) built.push({ ...found, file, line: i + 1 });
      }
    },
    hitsFor(images: Image[], most: number): UsageHit[] {
      return images.flatMap((image) =>
        built
          .filter((path) => leadsTo(path, image))
          .slice(0, most)
          .map(({ file, line }) => ({
            assetId: image.id,
            sourceId: image.sourceId,
            relPath: file.relPath,
            absPath: file.absPath,
            line,
            snippet: (file.lines[line - 1] ?? "").trim().slice(0, 200),
            commented: false,
            sure: false,
            written: null,
          })),
      );
    },
  };
}
