"use client";

import { ErrorState } from "@/components/primitives/ErrorState";
import { Loading } from "@/components/primitives/Loading";
import { SearchScreen } from "@/components/search/SearchScreen";
import { useSelectedSource } from "@/lib/hooks/useSelectedSource";
import { useNewFiles } from "@/lib/queries/refresh";
import { useRefreshAfterIndex } from "@/lib/queries/sources";
import { useStock } from "@/lib/queries/stock";

export default function Page() {
  const source = useSelectedSource();
  useRefreshAfterIndex(source);
  const isUpToDate = useNewFiles(source?.id);
  const stock = useStock(source?.id ?? 0);
  if (!source) return null;
  if (stock.isError) {
    return (
      <div className="m-auto w-full max-w-140 p-8">
        <ErrorState
          error={stock.error}
          title={`Couldn’t load ${source.label}`}
          onRetry={() => stock.refetch()}
        />
      </div>
    );
  }
  if (!stock.data) return <Loading>Loading {source.label}…</Loading>;
  return (
    <SearchScreen key={source.id} source={source} stocks={stock.data} isUpToDate={isUpToDate} />
  );
}
