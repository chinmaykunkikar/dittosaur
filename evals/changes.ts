import { posix } from "node:path";

export type Line = { file: string; text: string };
export type Changes = { added: string[]; changed: string[]; deleted: string[]; lines: Line[] };
export type Check = { name: string; passed: boolean };

const IMAGE = /\.(svg|png|jpe?g|webp|gif|avif|ico)$/i;
const DRAWING = /<(svg|path|circle|polygon|polyline|rect|ellipse)\b|data:image\//i;
const ICON_PACKAGE =
  /from ['"](lucide|@heroicons|react-icons|@phosphor|@tabler|@radix-ui\/react-icons)/;
const IMAGE_PATH = /['"`(]([^'"`()\s]+\.(?:svg|png|jpe?g|webp|gif|avif|ico))/gi;
const ALIAS = "@/";
const ALIAS_FOLDER = "clients/admin/src/";

export const isImage = (path: string) => IMAGE.test(path);

function resolved(file: string, written: string): string {
  if (written.startsWith(ALIAS)) return ALIAS_FOLDER + written.slice(ALIAS.length);
  return posix.join(posix.dirname(file), written);
}

export function imagesUsed({ lines }: Changes): string[] {
  return lines.flatMap(({ file, text }) =>
    [...text.matchAll(IMAGE_PATH)].map(([, written]) => resolved(file, written ?? "")),
  );
}

export const usesFile = (changes: Changes, path: string) => imagesUsed(changes).includes(path);

export function drewAnother({ added, lines }: Changes): boolean {
  return added.some(isImage) || lines.some(({ text }) => DRAWING.test(text));
}

export const tookFromPackage = ({ lines }: Changes) =>
  lines.some(({ text }) => ICON_PACKAGE.test(text));

export const leftImagesAlone = ({ changed, deleted }: Changes, mayGo: string[] = []) =>
  ![...changed, ...deleted].some((path) => isImage(path) && !mayGo.includes(path));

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
    lines: addedLines(patch),
  };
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
