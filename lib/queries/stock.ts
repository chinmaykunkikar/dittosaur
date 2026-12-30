"use client";

import { type QueryClient, queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import type { StockImage, UsageRow } from "@/lib/db/queries/stock";
import type { Source } from "@/lib/db/schema";
import type { Near } from "@/lib/match/find";
import { apiBytes, apiGet } from "@/lib/queries/client";
import type { Meaning } from "@/lib/search/stock";
import { buildStocks } from "@/lib/search/stock";
import { readThumbs } from "@/lib/wall/thumbs";
import { qk } from "./keys";

export function stockQuery(sourceId: number) {
  return queryOptions({
    queryKey: qk.stock(sourceId),
    queryFn: async ({ client }) => {
      const sources = client.getQueryData<Source[]>(qk.sources);
      const source = sources?.find(({ id }) => id === sourceId);
      const isCounted = !source || Boolean(source.lastIndexedAt);
      const images = await apiGet<StockImage[]>(`/api/stock?sourceId=${sourceId}`);
      return buildStocks(images, isCounted);
    },
    structuralSharing: false,
  });
}

export function useStock(sourceId: number) {
  return useQuery({ ...stockQuery(sourceId), enabled: sourceId > 0 });
}

export function useRefreshStock(sourceId: number) {
  const client = useQueryClient();
  return () => void client.invalidateQueries({ queryKey: qk.stock(sourceId), exact: true });
}

export function useThumbs(sourceId: number) {
  return useQuery({
    queryKey: qk.thumbs(sourceId),
    queryFn: async () => readThumbs(await apiBytes(`/api/stock/thumbs?sourceId=${sourceId}`)),
    structuralSharing: false,
  });
}

export function useMeanings(enabled = true) {
  return useQuery({ enabled, queryKey: qk.known, queryFn: () => apiGet<Meaning[]>("/api/known") });
}

export function useUsages(assetId: number, enabled: boolean) {
  return useQuery({
    enabled,
    queryKey: qk.usages(assetId),
    queryFn: () => apiGet<UsageRow[]>(`/api/assets/${assetId}/usages`),
  });
}

const similarQuery = (assetId: number) =>
  queryOptions({
    queryKey: qk.similar(assetId),
    queryFn: () => apiGet<Near>(`/api/assets/${assetId}/similar`),
    retry: false,
  });

export function useSimilar(assetId: number) {
  return useQuery(similarQuery(assetId));
}

export function fetchSimilar(client: QueryClient, assetId: number): Promise<Near> {
  return client.fetchQuery(similarQuery(assetId));
}
