"use client";

import { useMutation } from "@tanstack/react-query";
import { apiPost } from "@/lib/queries/client";
import type { Source } from "../db/schema";

export function useReindex(sourceId: number) {
  return useMutation({
    mutationFn: () => apiPost<Source, object>(`/api/sources/${sourceId}/reindex`, {}),
  });
}
