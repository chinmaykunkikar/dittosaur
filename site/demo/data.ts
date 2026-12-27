import type { StockImage, UsageRow } from "@/lib/db/queries/stock";
import type { Source } from "@/lib/db/schema";
import type { Kind } from "@/lib/match/kind";

export type DemoProject = { commit: string; date: string; source: Source; images: StockImage[] };

export type DemoShape = {
  id: number;
  path: string;
  name: string;
  hash: string;
  kind: Kind | null;
  shapes: string;
  scene: string | null;
};

export type DemoUsages = Record<string, UsageRow[]>;

const loaded = new Map<string, Promise<unknown>>();

export function demoJson<T>(name: string): Promise<T> {
  const url = `/demo/${name}.json`;
  const hit = loaded.get(url) ?? load(url).then((res) => res.json());
  loaded.set(url, hit);
  hit.catch(() => loaded.delete(url));
  return hit as Promise<T>;
}

export async function load(url: string): Promise<Response> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Couldn’t load ${url}`);
  return res;
}
