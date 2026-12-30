import type { Db } from "@/lib/db/client";
import { listStock } from "@/lib/db/queries/stock";
import type { Source } from "@/lib/db/schema";
import { uncheckedText } from "@/lib/match/checked";
import type { RankedImage } from "@/lib/match/find";
import { knownIcons } from "@/lib/match/known";
import type { VerdictKind } from "@/lib/match/verdict";
import { meaningfulWords } from "@/lib/match/words";
import { buildStock, type Item, type Meaning, sameMeaning, search } from "@/lib/search/stock";
import { plural } from "@/lib/search/wording";

type Answer = {
  verdict: VerdictKind | "related";
  matches: Pick<RankedImage, "relPath" | "writeAs" | "via">[];
};

function checkedIn(db: Db, source: Source) {
  const stock = listStock(db, source.id);
  const icons = stock.filter(({ kind }) => kind === "icon").length;
  return { icons, pictures: stock.length - icons };
}

function answerText({ verdict, matches }: Answer, project: string): string {
  const [first] = matches;
  const path = first?.relPath;
  const how = first?.writeAs && first.writeAs !== path ? ` Write it as ${first.writeAs}.` : "";
  if (verdict === "same") return `${project} already has it: ${path}. Use that file.${how}`;
  if (verdict === "near") {
    return `${project} has one very like it: ${path}. Look at that file, and use it unless the difference matters.${how}`;
  }
  if (verdict === "related" && first?.via === "shape") {
    return `No file in ${project} has that name, but going by its shape ${path} may be one. Look at that file before you add another.${how}`;
  }
  if (verdict === "related") {
    return `No file in ${project} has that name, but these mean the same. Look at ${path} first.${how}`;
  }
  if (verdict === "none") return `No image file in ${project} is a match.`;
  return `${project} may have it: ${path}. Look at that file before you add another.${how}`;
}

export function withContext<T extends Answer>(db: Db, source: Source, found: T, hint?: string) {
  const checked = checkedIn(db, source);
  const unchecked = found.verdict === "none" ? uncheckedText(source.reach) : null;
  const compared = `Dittosaur checked ${plural(checked.icons, "icon file")} and ${plural(checked.pictures, "picture")}.`;
  const look = unchecked && `${unchecked} Search the code before you add a new one.`;
  const say = [answerText(found, source.label), hint, compared, look].filter(Boolean).join(" ");
  return { say, ...found, checked, notChecked: source.reach };
}

function asMatch(
  { path, name, uses, maybe }: Item,
  writeAs: string | null,
  via: RankedImage["via"],
): RankedImage {
  return {
    relPath: path,
    writeAs,
    name,
    via,
    usageCount: uses,
    maybeUsageCount: maybe,
  };
}

const TRY_THE_DRAWING =
  "If you have a drawing to add, pass it as svg first: its shape can match a file that this name missed.";

export function findByName(db: Db, source: Source, name: string, most: number) {
  const images = listStock(db, source.id);
  const written = new Map(images.map((image) => [image.path, image.written]));
  const { items } = buildStock(images);
  const meanings = knownIcons().map((icon): Meaning => [icon.words, icon.tags, icon.name]);
  const { whole, starts, alike, drawn, words } = search(name, items, meanings);
  const text = words.join(" ");
  const wanted = meaningfulWords(text);
  const isNamed = whole.length > 0 || alike.length === 0;
  const named = [...whole, ...starts];
  const found = [...new Set(isNamed ? [...named, ...drawn.exact] : [...alike, ...named])];
  const hasName = (item: Item) =>
    named.includes(item) || wanted.every((word) => item.words.includes(word));
  const related = sameMeaning(text, items, meanings);
  const viaOf = (item: Item) => {
    if (hasName(item)) return "name";
    return drawn.exact.includes(item) || !related.includes(item) ? "shape" : "name";
  };
  const matches = found
    .slice(0, most)
    .map((item) => asMatch(item, written.get(item.path) ?? null, viaOf(item)));
  if (found.length === 0) {
    return { found: { verdict: "none" as const, matches, ifNew: null }, hint: TRY_THE_DRAWING };
  }
  const twin = isNamed ? drawn.exact.find((item) => !hasName(item)) : undefined;
  return {
    found: { verdict: isNamed ? ("named" as const) : ("related" as const), matches, ifNew: null },
    hint: twin && `Going by its shape, ${twin.path} may be one too.`,
  };
}
