"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { apiPost } from "@/lib/queries/client";
import type { Source } from "../db/schema";
import { qk } from "./keys";

const EVERY_MS = 5000;
const REST = 20;

type Look = { source: Source; isReading: boolean };

export function useNewFiles(sourceId: number | undefined): boolean {
  const client = useQueryClient();
  const [upToDate, setUpToDate] = useState<number | null>(null);
  const { mutateAsync: look } = useMutation({
    mutationFn: (withCode: boolean) =>
      apiPost<Look, object>(`/api/sources/${sourceId}/refresh`, { withCode }),
    onSuccess: ({ source: { id, lastIndexedAt }, isReading }) => {
      if (!isReading) setUpToDate(id);
      const known = client.getQueryData<Source[]>(qk.sources)?.find((s) => s.id === id);
      const wasReadElsewhere = known && known.lastIndexedAt !== lastIndexedAt;
      if (wasReadElsewhere) void client.invalidateQueries({ queryKey: qk.sources });
    },
  });

  useEffect(() => {
    if (sourceId === undefined) return;
    let next: ReturnType<typeof setTimeout> | undefined;
    let hasLeft = false;
    const lookAgain = async (withCode: boolean) => {
      clearTimeout(next);
      const startedAt = performance.now();
      if (!document.hidden) await look(withCode).catch(() => null);
      const took = performance.now() - startedAt;
      clearTimeout(next);
      if (!hasLeft) next = setTimeout(lookAgain, Math.max(EVERY_MS, took * REST), false);
    };
    const onReturn = () => void lookAgain(true);
    onReturn();
    window.addEventListener("focus", onReturn);
    return () => {
      hasLeft = true;
      clearTimeout(next);
      window.removeEventListener("focus", onReturn);
    };
  }, [sourceId, look]);

  return upToDate !== null && upToDate === sourceId;
}
