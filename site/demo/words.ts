import type { Kind } from "@/lib/match/kind";
import type { Item, Meaning, Stocks } from "@/lib/search/stock";
import { layOut } from "@/lib/search/views";

const MOST = 9;
const KIND: Kind = "icon";

export type Shown = Pick<Item, "id" | "name" | "title" | "path" | "uses" | "maybe" | "pale">;
export type ShownGroup = { title: string; from: number; items: Shown[] };
export type WordAnswer = { title: string; groups: ShownGroup[]; more: number };

const trimmed = ({ id, name, title, path, uses, maybe, pale }: Item): Shown => ({
  id,
  name,
  title,
  path,
  uses,
  maybe,
  pale,
});

type Whole = { title: string; items: Item[] };

const withPlaces = (groups: Whole[]) =>
  groups.map(({ title, items }, i) => {
    const from = groups.slice(0, i).reduce((n, group) => n + group.items.length, 0);
    return { title, from, items: items.slice(0, Math.max(0, MOST - from)).map(trimmed) };
  });

export function wordAnswer(text: string, stocks: Stocks, meanings: Meaning[]): WordAnswer {
  const view = { type: "search" as const, text };
  const laid = layOut(view, KIND, { stocks, meanings, columns: MOST, project: "the project" });
  const whole = laid.groups ?? [{ title: "", items: [...(laid.keep ?? [])] }];
  const count = laid.count ?? whole.reduce((n, { items }) => n + items.length, 0);
  return {
    title: laid.title ?? `Named “${text}”`,
    groups: withPlaces(whole).filter(({ items }) => items.length > 0),
    more: Math.max(0, count - MOST),
  };
}
