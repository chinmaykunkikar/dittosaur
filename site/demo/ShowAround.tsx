"use client";

import { useExplorerStore } from "@/lib/store";

export function ShowAround() {
  const isTourOver = useExplorerStore((s) => s.tour.isOver);
  const startTour = useExplorerStore((s) => s.startTour);
  if (!isTourOver) return null;
  return (
    <button
      type="button"
      onClick={startTour}
      className="hidden flex-none cursor-pointer py-3 font-semibold underline-offset-4 hover:underline phone:block"
    >
      Show me around
    </button>
  );
}
