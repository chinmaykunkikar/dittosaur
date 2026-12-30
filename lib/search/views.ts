import type { Near, PictureMatch } from "@/lib/match/find";
import type { Kind } from "@/lib/match/kind";
import {
  type Found,
  type Item,
  type Meaning,
  otherStyles,
  type Stock,
  type Stocks,
  search,
  shareWord,
  similarNames,
} from "./stock";

export const MANY = 160;

export type FilterKey = "copies" | "unused" | "fresh";
export type Picture = { url: string; name: string | null };
export type Check = { picture: Picture; match: PictureMatch };

export type View =
  | { type: "all" }
  | { type: "filter"; key: FilterKey }
  | { type: "search"; text: string; within?: FilterKey }
  | { type: "pick"; item: Item; near: Near | null; onWall?: boolean }
  | { type: "check"; check: Check };

export type Group = { title: string; items: Item[]; lead?: boolean; total: number; count: string };

export type Laid = {
  keep: Set<Item> | null;
  groups: Group[] | null;
  first: Item | null;
  count?: number;
  found?: Record<Kind, number>;
  title?: string;
  mark?: string;
};

type Draft = { title: string; items: Item[]; lead?: boolean; ranked?: boolean; most?: number };

export type Context = { stocks: Stocks; meanings: Meaning[]; columns: number; project: string };
type Local = Context & { kind: Kind; stock: Stock };

const GAPS: Record<
  Kind,
  { same: number; next: number; alike: number; named: number; any: number }
> = {
  icon: { same: 0.11, next: 0.35, alike: 0.16, named: 0.35, any: 9 },
  picture: { same: 0.16, next: 0.3, alike: 0.24, named: 0.45, any: 0.4 },
};

export function filtered(stock: Stock, key: FilterKey): Item[] {
  if (key === "fresh") return stock.fresh;
  return key === "copies" ? stock.repeated : stock.unused;
}

export function underPopover(trail: View[]): View[] {
  const top = trail.at(-1);
  return top?.type === "pick" && top.onWall ? trail.slice(0, -1) : trail;
}

export function filterOn(trail: View[]): FilterKey | undefined {
  const view = underPopover(trail).at(-1);
  if (view?.type === "filter") return view.key;
  return view?.type === "search" ? view.within : undefined;
}

export function textIn(trail: View[]): string {
  const view = underPopover(trail).at(-1);
  return view?.type === "search" ? view.text : "";
}

export const FILTER_LABELS: Record<FilterKey, string> = {
  copies: "duplicates",
  unused: "unreferenced images",
  fresh: "new images",
};

function distinct(drafts: Draft[], limit: number): Group[] {
  const seen = new Set<Item>();
  return drafts.flatMap(({ title, items, lead, ranked, most = limit }) => {
    const every = [...new Set(items)].filter((i) => !seen.has(i));
    const shown = every.slice(0, most);
    for (const item of every) seen.add(item);
    if (shown.length === 0) return [];
    const whole = ranked || shown.length === every.length;
    const count = whole
      ? `${shown.length}`
      : `${shown.length} of ${every.length.toLocaleString("en")}`;
    return [{ title, lead, items: shown, total: every.length, count }];
  });
}

export function layOut(view: View, kind: Kind, shared: Context, under?: View): Laid {
  const context: Local = { ...shared, kind, stock: shared.stocks[kind] };
  if (view.type === "all") return { keep: null, groups: null, first: null };
  if (view.type === "filter") {
    const list = filtered(context.stock, view.key);
    return { keep: new Set(list), groups: null, first: null, count: list.length };
  }
  if (view.type === "search") return layOutSearch(view, context);
  if (view.type === "pick") {
    const laid = layOutPick(view, context);
    if (!view.onWall) return laid;
    const isNarrowed = under?.type === "filter" || under?.type === "search";
    const below = isNarrowed ? layOut(under, kind, shared) : null;
    const { count, found } = below ?? {};
    const keep = below?.keep?.size ? below.keep : null;
    return { ...laid, keep, groups: null, count, found };
  }
  return layOutCheck(view.check, context);
}

function searchGroups(text: string, found: Found, columns: number): Draft[] {
  const { whole, starts, inside, alike, spelled } = found;
  const sameThing = { title: "Similar meaning", items: alike, most: columns * 2, ranked: true };
  if (whole.length === 0 && alike.length > 0) {
    return [sameThing, { title: `Starts with “${spelled ?? text}”`, items: starts }];
  }
  const named = [...whole, ...starts];
  if (named.length > 0) return [{ title: "", items: named }, sameThing];
  return [{ title: `“${text}” inside another word`, items: inside }];
}

function searchTitle(text: string, { whole, starts, alike, spelled }: Found): string {
  if (spelled) return `No file is named “${text}”. Did you mean “${spelled}”?`;
  const isNamed = whole.length > 0 || (starts.length > 0 && alike.length === 0);
  return isNamed ? `Named “${text}”` : `No file is named “${text}”`;
}

const countShown = (groups: Group[]) => groups.reduce((sum, { items }) => sum + items.length, 0);

function layOutSearch(
  { text, within }: Extract<View, { type: "search" }>,
  { stock, stocks, kind, meanings, columns }: Local,
): Laid {
  const lookIn = (among: Item[]) => {
    const found = search(text, among, meanings);
    return { found, groups: distinct(searchGroups(text.trim(), found, columns), MANY) };
  };
  const { found, groups } = lookIn(within ? filtered(stock, within) : stock.items);
  const other = kind === "icon" ? "picture" : "icon";
  const elsewhere = countShown(lookIn(stocks[other].items).groups);
  const countsFor = (count: number) =>
    ({ [kind]: count, [other]: elsewhere }) as Record<Kind, number>;
  const named = [...found.whole, ...found.starts];
  const mark = found.words[0];
  if (named.length > MANY) {
    const count = named.length;
    const first = named[0] ?? null;
    return { keep: new Set(named), groups: null, first, count, found: countsFor(count), mark };
  }
  const count = countShown(groups);
  const isGuess = named.length + found.alike.length === 0;
  return {
    keep: new Set(),
    groups,
    first: isGuess ? null : (groups[0]?.items[0] ?? null),
    count,
    found: countsFor(count),
    title: `${searchTitle(text.trim(), found)}${within ? `, ${FILTER_LABELS[within]} only` : ""}`,
    mark,
  };
}

function known(near: Near, stock: Stock, most: number): Item[] {
  return near.flatMap(([id, gap]) => {
    const item = stock.byId.get(id);
    return item && gap <= most ? [item] : [];
  });
}

function lookAlikes(item: Item, near: Near, stock: Stock): Item[] {
  const { alike: close, named } = GAPS[item.kind];
  return near.flatMap(([id, gap]) => {
    const other = stock.byId.get(id);
    const alike = other && (gap <= close || (gap <= named && shareWord(item, other)));
    return other && alike ? [other] : [];
  });
}

export function copiesOf(item: Item, stock: Stock): Item[] {
  return (stock.copies.get(item.hash) ?? []).filter((other) => other.id !== item.id);
}

export function twinOf(item: Item, near: Near, stock: Stock): Item | null {
  const [oldest] = copiesOf(item, stock).sort((a, b) => a.seenAt - b.seenAt);
  return oldest ?? lookAlikes(item, near, stock)[0] ?? null;
}

export function similarTo(item: Item, near: Near, stock: Stock, columns = MANY): Group[] {
  return distinct(
    [
      { title: "Exact copies", items: copiesOf(item, stock), most: MANY },
      { title: "Other sizes and styles", items: otherStyles(item, stock.items), most: MANY },
      { title: "Look-alikes", items: lookAlikes(item, near, stock), most: columns * 2 },
      { title: "Similar names", items: similarNames(item, stock.items), ranked: true },
    ],
    columns,
  );
}

function layOutPick(
  { item, near }: Extract<View, { type: "pick" }>,
  { stock, columns }: Local,
): Laid {
  const groups = similarTo(item, near ?? [], stock, columns);
  return { keep: new Set([item]), groups, first: item, title: `Like ${item.name}` };
}

function oneOfEach(items: Item[]): Item[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = item.words.join(" ") || item.name;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function layOutCheck({ picture, match }: Check, local: Local): Laid {
  const { stock, kind: of, columns, project } = local;
  const gapsFor = GAPS[of];
  const { near, kind } = match;
  const gaps = new Map(near);
  const lead = match.lead === null ? undefined : stock.byId.get(match.lead);
  const named = match.named.flatMap((id) => stock.byId.get(id) ?? []);
  const related = match.related.flatMap((id) => stock.byId.get(id) ?? []);
  const title = picture.name ? `Your picture, ${picture.name}` : "Your picture";
  if (!lead) {
    const nearest = {
      title: of === "icon" ? "Nearest shapes" : "Nearest pictures",
      items: oneOfEach(known(near, stock, gapsFor.any)),
    };
    const groups = distinct(
      [
        { ...nearest, most: columns * 2, ranked: true },
        { title: "Similar meaning", items: related, ranked: true },
      ],
      columns,
    );
    return { keep: new Set(), groups, first: null, title };
  }
  const sure = kind === "same" || kind === "near";
  const closestFirst = (items: Item[]) =>
    [...items].sort((a, b) => (gaps.get(a.id) ?? 9) - (gaps.get(b.id) ?? 9));
  const same = sure ? known(near, stock, gapsFor.same) : [];
  const groups = distinct(
    [
      {
        title: sure ? `In ${project}` : "Closest",
        items: [lead, ...copiesOf(lead, stock), ...same],
        lead: true,
        most: MANY,
      },
      {
        title: "Other sizes and styles",
        items: closestFirst(otherStyles(lead, stock.items)),
        most: MANY,
      },
      {
        title: "Similar meaning",
        items: [...closestFirst(named), ...(sure ? [] : related)],
        ranked: true,
      },
      {
        title: "Next closest",
        items: sure ? lookAlikes(lead, near, stock) : oneOfEach(known(near, stock, gapsFor.next)),
        ranked: true,
      },
    ],
    columns,
  );
  return { keep: new Set(), groups, first: lead, title };
}
