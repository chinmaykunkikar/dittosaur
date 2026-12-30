import { useEffect, useState } from "react";
import { noteVisit } from "@/lib/visits";

export function useLastVisit(sourceId: number, isUpToDate: boolean): number {
  const [since, setSince] = useState<number | null>(null);
  useEffect(() => {
    const note = () => setSince(noteVisit(sourceId, isUpToDate));
    note();
    document.addEventListener("visibilitychange", note);
    window.addEventListener("focus", note);
    return () => {
      note();
      document.removeEventListener("visibilitychange", note);
      window.removeEventListener("focus", note);
    };
  }, [sourceId, isUpToDate]);
  return since ?? Number.POSITIVE_INFINITY;
}
