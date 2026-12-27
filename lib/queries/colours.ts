"use client";

import { useQuery } from "@tanstack/react-query";
import type { Palette } from "@/lib/colour/palette";
import { apiGet } from "@/lib/queries/client";
import { qk } from "./keys";

export function usePalette(sourceId: number, enabled: boolean) {
  return useQuery({
    queryKey: qk.colours(sourceId),
    queryFn: () => apiGet<Palette>(`/api/colours?sourceId=${sourceId}`),
    structuralSharing: false,
    enabled,
  });
}
