"use client";

import { useQuery } from "@tanstack/react-query";
import { ErrorState } from "@/components/primitives/ErrorState";
import { Loading } from "@/components/primitives/Loading";
import { SearchScreen } from "@/components/search/SearchScreen";
import { useStock } from "@/lib/queries/stock";
import { type DemoProject, demoJson } from "./data";

export function Demo() {
  const project = useQuery({
    queryKey: ["demo"],
    queryFn: () => demoJson<DemoProject>("project"),
  });
  const source = project.data?.source;
  const stock = useStock(source?.id ?? 0, true);
  return (
    <main className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex min-h-0 flex-1 flex-col *:flex-1">
        {source && stock.data ? <SearchScreen source={source} stocks={stock.data} /> : null}
        {project.isError ? (
          <ErrorState
            error={project.error}
            title="Couldn’t load the demo"
            onRetry={() => project.refetch()}
          />
        ) : null}
        {project.isError || stock.data ? null : <Loading>Loading Ghost…</Loading>}
      </div>
    </main>
  );
}
