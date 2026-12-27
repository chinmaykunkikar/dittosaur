import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";
import { qk } from "@/lib/queries/keys";
import { stockQuery } from "@/lib/queries/stock";

const image = { id: 1, path: "icons/star.svg", hash: "a", uses: 0, maybe: 0, kind: "icon" };
const source = (lastIndexedAt: string | null) => [{ id: 1, label: "repo", lastIndexedAt }];

afterEach(() => vi.unstubAllGlobals());

it("counts unreferenced files as soon as the first reading ends", async () => {
  vi.stubGlobal("fetch", async () => Response.json({ success: true, data: [image] }));
  const client = new QueryClient();
  client.setQueryData(qk.sources, source(null));
  const observer = new QueryObserver(client, stockQuery(1));
  const stop = observer.subscribe(() => {});
  const shown = () => observer.getCurrentResult().data?.icon;

  await vi.waitFor(() => expect(shown()?.items).toHaveLength(1));
  expect(shown()?.items[0]?.isCounted).toBe(false);
  expect(shown()?.unused).toEqual([]);

  client.setQueryData(qk.sources, source("2026-12-28"));
  await client.invalidateQueries({ queryKey: qk.stock(1) });
  expect(shown()?.items[0]?.isCounted).toBe(true);
  expect(shown()?.unused).toHaveLength(1);

  stop();
  client.clear();
});
