import { posix } from "node:path";

export type Line = { file: string; text: string };
export type Move = { from: string; to: string };
export type Changes = {
  added: string[];
  changed: string[];
  deleted: string[];
  moved: Move[];
  lines: Line[];
};
export type Check = { name: string; passed: boolean };

const IMAGE = /\.(svg|png|jpe?g|webp|gif|avif|ico)$/i;
const DRAWING = /<(svg|path|circle|polygon|polyline|rect|ellipse)\b|data:image\//i;
const ICON_PACKAGE =
  /from ['"](lucide|@heroicons|react-icons|@phosphor|@tabler|@radix-ui\/react-icons|@wordpress\/icons|gridicons)/;
const IMAGE_PATH = /['"`(]([^'"`()\s]+\.(?:svg|png|jpe?g|webp|gif|avif|ico))/gi;
const ALIASES = { "@/": "clients/admin/src/", "calypso/": "client/" };

export const isImage = (path: string) => IMAGE.test(path);

function resolved(file: string, written: string): string {
  for (const [alias, folder] of Object.entries(ALIASES)) {
    if (written.startsWith(alias)) return folder + written.slice(alias.length);
  }
  return posix.join(posix.dirname(file), written);
}

export function imagesUsed({ lines, moved }: Changes): string[] {
  const before = new Map(moved.map(({ from, to }) => [to, from]));
  return lines
    .flatMap(({ file, text }) =>
      [...text.matchAll(IMAGE_PATH)].map(([, written]) => resolved(file, written ?? "")),
    )
    .map((path) => before.get(path) ?? path);
}

export const usesFile = (changes: Changes, path: string) => imagesUsed(changes).includes(path);

export function drewAnother({ added, moved, lines }: Changes): boolean {
  const isNew = (path: string) => isImage(path) && !moved.some(({ to }) => to === path);
  return added.some(isNew) || lines.some(({ text }) => DRAWING.test(text));
}

export const tookFromPackage = ({ lines }: Changes) =>
  lines.some(({ text }) => ICON_PACKAGE.test(text));

export function leftImagesAlone({ changed, deleted, moved }: Changes, mayGo: string[] = []) {
  const expected = [...mayGo, ...moved.map(({ from }) => from)];
  return ![...changed, ...deleted].some((path) => isImage(path) && !expected.includes(path));
}

export function changesFrom(nameStatus: string, patch: string): Changes {
  const files = nameStatus
    .split("\n")
    .filter(Boolean)
    .map((row) => row.split("\t"));
  const withStatus = (status: string) =>
    files.filter(([s]) => s === status).map(([, path]) => path ?? "");
  return {
    added: withStatus("A"),
    changed: withStatus("M"),
    deleted: withStatus("D"),
    moved: movesIn(patch),
    lines: addedLines(patch),
  };
}

function movesIn(patch: string): Move[] {
  const images = patch.split(/^diff --git /m).flatMap((part) => {
    const [, path = ""] = part.match(/^a\/\S+ b\/(\S+)$/m) ?? [];
    const rows = part.slice(part.indexOf("\n@@")).split("\n").slice(2);
    const drawing = rows.filter((row) => /^[+-]/.test(row)).map((row) => row.slice(1));
    const isWhole = isImage(path) && drawing.length > 0;
    return isWhole ? [{ path, part, drawing: drawing.join("\n") }] : [];
  });
  const gone = images.filter(({ part }) => /^deleted file mode/m.test(part));
  return images
    .filter(({ part }) => /^new file mode/m.test(part))
    .flatMap(({ path, drawing }) => {
      const from = gone.find((old) => old.drawing === drawing)?.path;
      return from ? [{ from, to: path }] : [];
    });
}

function addedLines(patch: string): Line[] {
  return patch.split(/^diff --git /m).flatMap((part) => {
    const file = part.match(/^\+\+\+ b\/(.+)$/m)?.[1];
    if (!file || isImage(file)) return [];
    return part
      .slice(part.indexOf("\n@@"))
      .split("\n")
      .filter((row) => row.startsWith("+"))
      .map((row) => ({ file, text: row.slice(1) }));
  });
}
