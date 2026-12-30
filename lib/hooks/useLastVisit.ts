import { useEffect } from "react";
import { useExplorerStore } from "@/lib/store";

export function useLastVisit(sourceId: number): number {
  const visit = useExplorerStore((s) => s.visit);
  useEffect(() => {
    const note = () => visit(sourceId);
    note();
    document.addEventListener("visibilitychange", note);
    return () => {
      note();
      document.removeEventListener("visibilitychange", note);
    };
  }, [visit, sourceId]);
  return useExplorerStore((s) => s.visits[sourceId]?.since) ?? Number.POSITIVE_INFINITY;
}
