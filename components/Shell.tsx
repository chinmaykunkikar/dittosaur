"use client";

import { type ReactNode, useEffect } from "react";
import type { Source } from "@/lib/db/schema";
import { useSelectedSource } from "@/lib/hooks/useSelectedSource";
import { hasImages, type Reading, useIndexerStatus } from "@/lib/queries/indexer-status";
import { useReindex } from "@/lib/queries/reindex";
import { useSources } from "@/lib/queries/sources";
import { useExplorerStore } from "@/lib/store";
import { FirstReading } from "./indexing/FirstReading";
import { ReadingLine } from "./indexing/ReadingLine";
import { ErrorState } from "./primitives/ErrorState";
import { Loading } from "./primitives/Loading";
import { FirstIndex } from "./projects/FirstIndex";
import { FirstProject } from "./projects/FirstProject";

function useProjectInAddress(): void {
  const select = useExplorerStore((s) => s.setSelectedSource);
  useEffect(() => {
    const id = Number(new URLSearchParams(window.location.search).get("project"));
    if (!Number.isInteger(id) || id <= 0) return;
    select(id);
    window.history.replaceState(null, "", window.location.pathname);
  }, [select]);
}

export function Shell({ children }: { children: ReactNode }) {
  const reading = useIndexerStatus();
  useProjectInAddress();
  return (
    <div className="group/shell relative flex h-dvh flex-col overflow-hidden bg-bg">
      <Content reading={reading}>{children}</Content>
    </div>
  );
}

function Content({ reading, children }: { reading: Reading | null; children: ReactNode }) {
  const sources = useSources();
  const source = useSelectedSource();
  const select = useExplorerStore((s) => s.setSelectedSource);

  if (sources.isLoading) return <Loading>Loading…</Loading>;
  if (sources.isError) {
    return (
      <div className="m-auto w-full max-w-140 p-8">
        <ErrorState
          error={sources.error}
          title="Couldn’t load your projects"
          onRetry={() => sources.refetch()}
        />
      </div>
    );
  }
  if (!source) {
    return reading ? <FirstReading reading={reading} /> : <FirstProject onAdded={select} />;
  }

  const mine = reading?.sourceId === source.id ? reading : null;
  const isFirst = !source.lastIndexedAt;
  const isShown = !isFirst || (mine !== null && hasImages(mine) && !mine.error);
  if (!isShown) return <NotRead source={source} reading={mine} />;
  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      <ReadingLine reading={mine} isFirst={isFirst} />
    </>
  );
}

function NotRead({ source, reading }: { source: Source; reading: Reading | null }) {
  const reindex = useReindex(source.id);
  return reading ? (
    <FirstReading reading={reading} onRetry={() => reindex.mutate()} />
  ) : (
    <FirstIndex source={source} />
  );
}
