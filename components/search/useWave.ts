import { type RefObject, useEffect, useRef, useState } from "react";
import type { Item } from "@/lib/search/stock";
import { useExplorerStore } from "@/lib/store";
import { wave } from "@/lib/wall/entrance";
import type { Thumbs } from "@/lib/wall/thumbs";
import type { Wall } from "@/lib/wall/wall";

const LONG_AGO = Number.NEGATIVE_INFINITY;

export function useWave(
  wall: RefObject<Wall | null>,
  thumbs: Thumbs | undefined,
  items: Item[],
  sourceId: number,
) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const startedAt = useRef<number | null>(null);
  const greet = useExplorerStore((s) => s.greet);
  const [isFirstLook] = useState(() => !useExplorerStore.getState().greeted.includes(sourceId));

  useEffect(() => {
    if (!isFirstLook) return;
    const skip = () => {
      if (startedAt.current === null) greet(sourceId);
      startedAt.current = LONG_AGO;
    };
    window.addEventListener("click", skip, true);
    window.addEventListener("keydown", skip, true);
    return () => {
      window.removeEventListener("click", skip, true);
      window.removeEventListener("keydown", skip, true);
    };
  }, [isFirstLook, greet, sourceId]);

  useEffect(() => {
    if (!isFirstLook || !thumbs || items.length === 0) return;
    const play = () => {
      const stage = canvas.current;
      if (!stage || document.hidden) return;
      if (startedAt.current === null) {
        startedAt.current = performance.now();
        greet(sourceId);
      }
      const entrance = wave(stage.clientWidth, stage.clientHeight);
      wall.current?.arrive({ stage, entrance, startedAt: startedAt.current });
    };
    play();
    document.addEventListener("visibilitychange", play);
    return () => document.removeEventListener("visibilitychange", play);
  }, [thumbs, items, isFirstLook, wall, greet, sourceId]);

  return canvas;
}
