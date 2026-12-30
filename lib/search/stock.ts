import type { StockImage } from "@/lib/db/queries/stock";
import type { Kind } from "@/lib/match/kind";
import {
  coreParts,
  fileNameIn,
  meaningfulWords,
  nameParts,
  sameWords,
  withoutExtension,
  withoutSizes,
} from "@/lib/match/words";
import { closestWord } from "./spelling";

export type Item = StockImage & {
  written: string;
  index: number;
  name: string;
  title: string;
  folders: string[];
  parts: string[];
  core: string[];
  words: string[];
  place: string | null;
  isCounted: boolean;
};

export type Stock = {
  items: Item[];
  byId: Map<number, Item>;
  copies: Map<string, Item[]>;
  unsettled: Item[][];
  repeated: Item[];
  unused: Item[];
  fresh: Item[];
};

export type Stocks = Record<Kind, Stock>;

export type Meaning = [words: string[], tags: string[]];

function groupBy(items: Item[], key: (item: Item) => string): Map<string, Item[]> {
  const out = new Map<string, Item[]>();
  for (const item of items) {
    const list = out.get(key(item));
    if (list) list.push(item);
    else out.set(key(item), [item]);
  }
  return out;
}

function toItem(image: StockImage, index: number, isCounted: boolean): Item {
  const folders = image.path.split("/");
  const name = folders.pop() ?? image.path;
  const title = withoutExtension(name);
  const parts = nameParts(title);
  const words = meaningfulWords(name);
  return {
    ...image,
    written: image.written ?? image.path,
    index,
    name,
    title,
    folders,
    parts,
    core: coreParts(parts),
    words,
    place: null,
    isCounted,
  };
}

function distinctFolder(item: Item, sameTitle: Item[]): string | null {
  if (sameTitle.length < 2) return null;
  const others = sameTitle.filter((o) => o !== item);
  const own = [...item.folders].reverse();
  return own.find((f) => others.every((o) => !o.folders.includes(f))) ?? own[0] ?? null;
}

const HOUSE_SHARE = 0.15;
const HOUSE_LEAST = 12;

function withoutHousePrefix(items: Item[]): Item[] {
  const seen = new Map<string, number>();
  for (const { words } of items) for (const w of words) seen.set(w, (seen.get(w) ?? 0) + 1);
  const most = Math.max(HOUSE_LEAST, items.length * HOUSE_SHARE);
  const isHouse = (word: string) => (seen.get(word) ?? 0) >= most;
  return items.map((item) => {
    const from = item.words.findIndex((word) => !isHouse(word));
    return from > 0 ? { ...item, words: item.words.slice(from) } : item;
  });
}

export function buildStock(images: StockImage[], isCounted = true): Stock {
  const items = withoutHousePrefix(images.map((image, i) => toItem(image, i, isCounted)));
  const byTitle = groupBy(items, (i) => i.title.toLowerCase());
  for (const item of items) {
    item.place = distinctFolder(item, byTitle.get(item.title.toLowerCase()) ?? []);
  }
  const copies = groupBy(items, (i) => i.hash);
  const unsettled = [...copies.values()].filter(
    (set) => set.length > 1 && set.some(({ apart }) => !apart),
  );
  return {
    items,
    byId: new Map(items.map((i) => [i.id, i])),
    copies,
    unsettled,
    repeated: unsettled.flat(),
    unused: isCounted ? items.filter((i) => i.uses + i.maybe === 0) : [],
    fresh: [],
  };
}

export function buildStocks(images: StockImage[], isCounted = true): Stocks {
  const of = (kind: Kind) =>
    buildStock(
      images.filter((i) => i.kind === kind),
      isCounted,
    );
  return {
    icon: of("icon"),
    picture: of("picture"),
  };
}

export function withFresh({ icon, picture }: Stocks, since: number): Stocks {
  const mark = (stock: Stock): Stock => {
    const isRepeated = ({ hash }: Item) => (stock.copies.get(hash)?.length ?? 0) > 1;
    const fresh = stock.items
      .filter(({ seenAt }) => seenAt > since)
      .sort((a, b) => Number(isRepeated(b)) - Number(isRepeated(a)) || b.seenAt - a.seenAt);
    return { ...stock, fresh };
  };
  return { icon: mark(icon), picture: mark(picture) };
}

const isSameWord = (a: string, b: string) => a === b || a === `${b}s` || b === `${a}s`;

const startsAtWord = (parts: string[], text: string) =>
  parts.some((_, i) => parts.slice(i).join("").startsWith(text));

function rank({ parts, core }: Item, wanted: string[]): number {
  const [first = ""] = wanted;
  const whole = coreParts(wanted).join("");
  if (whole && core.join("") === whole) return 0;
  if (wanted.every((p) => parts.some((part) => isSameWord(part, p)))) {
    return isSameWord(core[0] ?? "", first) ? 1 : 2;
  }
  if (wanted.every((p) => startsAtWord(parts, p))) return core[0]?.startsWith(first) ? 3 : 4;
  return wanted.every((p) => parts.some((part) => part.includes(p))) ? 5 : 9;
}

export type Named = { whole: Item[]; starts: Item[]; inside: Item[] };

function byName(words: string[], among: Item[]): Named {
  const ranked = words.length === 0 ? [] : among.map((item) => ({ item, at: rank(item, words) }));
  const asTyped = ({ parts }: Item) => words.filter((word) => parts.includes(word)).length;
  const between = (from: number, to: number) =>
    ranked
      .filter(({ at }) => at >= from && at <= to)
      .sort(
        (a, b) =>
          a.at - b.at ||
          asTyped(b.item) - asTyped(a.item) ||
          a.item.core.length - b.item.core.length ||
          b.item.uses - a.item.uses ||
          a.item.index - b.item.index,
      )
      .map(({ item }) => item);
  return { whole: between(0, 2), starts: between(3, 4), inside: between(5, 5) };
}

const COMPONENT = /^<\s*([\p{L}_$][\p{L}\p{N}_$.]*)/u;

function wordsIn(text: string): string[] {
  const component = COMPONENT.exec(text.trim())?.[1];
  return nameParts(component ?? fileNameIn(text));
}

type Drawn = { exact: Item[]; loose: Item[] };

function drawnLike(text: string, among: Item[], meanings: Meaning[]): Drawn {
  const wanted = meaningfulWords(fileNameIn(text));
  const exact = new Set<string>();
  const loose = new Set<string>();
  for (const [words, tags] of wanted.length > 0 ? meanings : []) {
    if (sameWords(words, wanted)) exact.add(words.join(" "));
    else if (wanted.every((w) => words.includes(w) || tags.includes(w))) loose.add(words.join(" "));
  }
  const showing = (names: Set<string>, closest?: number) =>
    among
      .map((item) => ({
        item,
        at: item.shows.slice(0, closest).findIndex((name) => names.has(name)),
      }))
      .filter(({ at }) => at >= 0)
      .sort((a, b) => a.at - b.at || b.item.uses - a.item.uses)
      .map(({ item }) => item);
  return { exact: showing(exact), loose: showing(loose, 1) };
}

export type Found = Named & {
  alike: Item[];
  drawn: Drawn;
  words: string[];
  spelled: string | null;
};

function lookFor(wanted: string[], among: Item[], meanings: Meaning[]): Found {
  const readings = [wanted, withoutSizes(wanted), coreParts(wanted)];
  const tried = readings.map((words) => ({ words, ...byName(words, among) }));
  const best = tried.find(({ whole, starts }) => whole.length + starts.length > 0) ??
    tried.find(({ inside }) => inside.length > 0) ?? {
      words: wanted,
      whole: [],
      starts: [],
      inside: [],
    };
  const text = wanted.join(" ");
  const drawn = drawnLike(text, among, meanings);
  const alike = new Set([...drawn.exact, ...sameMeaning(text, among, meanings), ...drawn.loose]);
  return { ...best, alike: [...alike], drawn, spelled: null };
}

const isEmpty = ({ whole, starts, alike }: Found) =>
  whole.length + starts.length + alike.length === 0;

function* wordsKnown(among: Item[], meanings: Meaning[]): Generator<string> {
  for (const { parts } of among) yield* parts;
  for (const [words, tags] of meanings) {
    yield* words;
    yield* tags;
  }
}

export function search(text: string, among: Item[], meanings: Meaning[]): Found {
  const wanted = wordsIn(text);
  const found = lookFor(wanted, among, meanings);
  if (!isEmpty(found)) return found;
  const known = new Set(wordsKnown(among, meanings));
  const words = wanted.map((word) => (known.has(word) ? word : (closestWord(word, known) ?? word)));
  if (words.join(" ") === wanted.join(" ")) return found;
  const corrected = lookFor(words, among, meanings);
  return isEmpty(corrected) ? found : { ...corrected, inside: [], spelled: words.join(" ") };
}

export function sameMeaning(text: string, among: Item[], meanings: Meaning[]): Item[] {
  const wanted = meaningfulWords(fileNameIn(text));
  if (wanted.length === 0) return [];
  const near = new Map<string, number>();
  const add = (word: string) => near.set(word, (near.get(word) ?? 0) + 1);
  for (const [words, tags] of meanings) {
    if (sameWords(words, wanted)) tags.forEach(add);
    const [only] = words;
    if (only && words.length === 1 && wanted.every((w) => tags.includes(w))) add(only);
  }
  const strength = (item: Item) => Math.min(...item.words.map((w) => near.get(w) ?? 0));
  return among
    .filter((item) => item.words.length > 0 && strength(item) > 0)
    .sort((a, b) => strength(b) - strength(a) || b.uses - a.uses);
}

export function otherStyles(item: Item, items: Item[]): Item[] {
  return items.filter((other) => other.id !== item.id && sameWords(other.words, item.words));
}

export function similarNames(item: Item, items: Item[]): Item[] {
  const overlap = (other: Item) => {
    const shared = other.words.filter((w) => item.words.includes(w)).length;
    return shared / (item.words.length + other.words.length - shared || 1);
  };
  return items
    .filter((other) => other.id !== item.id)
    .map((other): [Item, number] => [other, overlap(other)])
    .filter(([, share]) => share >= 0.5)
    .sort((a, b) => b[1] - a[1])
    .map(([other]) => other);
}

export function shareWord(a: Item, b: Item): boolean {
  return a.words.some((w) => b.words.includes(w));
}
