"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { StageEvent } from "@/lib/indexer/events";
import { qk } from "./keys";

export type Reading = {
  sourceId: number;
  label: string;
  done: string[];
  images: number | null;
  log: string[];
  hasEnded: boolean;
  error: string | null;
};

const LINGER_MS = 1200;
const LINGER_AFTER_ERROR_MS = 8000;
const SHOWS_IMAGES = "load";

export const hasImages = ({ done }: Reading): boolean => done.includes(SHOWS_IMAGES);

export function nextReading(old: Reading | null, event: StageEvent): Reading | null {
  if (event.type === "run-start") {
    const { sourceId, label } = event;
    return { sourceId, label, done: [], images: null, log: [], hasEnded: false, error: null };
  }
  if (!old || old.sourceId !== event.sourceId || event.type === "stage-start") return old;
  if (event.type === "run-end") return { ...old, hasEnded: true };
  if (event.type === "run-error") return { ...old, hasEnded: true, error: event.error };
  const { stage, detail } = event;
  const images = stage === "scan" ? Number.parseInt(detail, 10) : old.images;
  return { ...old, images, done: [...old.done, stage], log: [...old.log, `${stage}: ${detail}`] };
}

export function useIndexerStatus(): Reading | null {
  const [reading, setReading] = useState<Reading | null>(null);
  const client = useQueryClient();

  useEffect(() => {
    const source = new EventSource("/api/status");
    let leaving: ReturnType<typeof setTimeout> | undefined;
    source.onmessage = ({ data }) => {
      const event = JSON.parse(data) as StageEvent;
      clearTimeout(leaving);
      setReading((old) => nextReading(old, event));
      const isListed = event.type === "run-start" || event.type === "run-end";
      if (isListed) void client.invalidateQueries({ queryKey: qk.sources });
      if (event.type === "run-error") void client.invalidateQueries();
      if (event.type !== "run-end" && event.type !== "run-error") return;
      const stay = event.type === "run-end" ? LINGER_MS : LINGER_AFTER_ERROR_MS;
      leaving = setTimeout(() => setReading(null), stay);
    };
    return () => {
      source.close();
      clearTimeout(leaving);
    };
  }, [client]);

  return reading;
}
