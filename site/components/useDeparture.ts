import { type RefObject, useEffect, useRef, useState } from "react";
import { prefersCalm } from "@/lib/motion";
import type { Item } from "@/lib/search/stock";
import { type NameBox, outOfNames } from "@/lib/wall/entrance";
import type { Thumbs } from "@/lib/wall/thumbs";
import type { Wall } from "@/lib/wall/wall";

function nameBoxes(stage: HTMLElement, items: Item[]): (NameBox | null)[] {
  const from = stage.getBoundingClientRect();
  const labels = [...(stage.parentElement?.querySelectorAll<HTMLElement>("li[data-id]") ?? [])];
  const list = labels[0]?.parentElement?.getBoundingClientRect() ?? from;
  const boxes = new Map(
    labels.map((label, i): [number, NameBox] => {
      const { left, top, width, height } = label.getBoundingClientRect();
      const isCutOff = top + height > list.bottom || left + width > list.right;
      return [
        Number(label.dataset.id),
        {
          left: list.left - from.left + ((left - list.left) % list.width),
          top: (isCutOff ? list.bottom : top) - from.top,
          width,
          height: isCutOff ? 0 : height,
          turn: i / labels.length,
        },
      ];
    }),
  );
  return items.map(({ id }) => boxes.get(id) ?? null);
}

const STAYS_MS = 200;

type Departure = {
  wall: RefObject<Wall | null>;
  stage: RefObject<HTMLCanvasElement | null>;
  items: Item[];
  thumbs: Thumbs | undefined;
  isLit: boolean;
};

export function useDeparture({ wall, stage, items, thumbs, isLit }: Departure) {
  const place = useRef<HTMLDivElement>(null);
  const [isWaiting, setWaiting] = useState(() => !prefersCalm());
  if (isWaiting && isLit) setWaiting(false);
  useEffect(() => {
    if (!isWaiting || !thumbs || !place.current) return;
    const leave = () => {
      const canvas = stage.current;
      if (!canvas) return;
      const blue = getComputedStyle(document.documentElement).getPropertyValue("--color-theirs");
      wall.current?.arrive({
        stage: canvas,
        entrance: outOfNames(nameBoxes(canvas, items), blue.trim()),
        startedAt: performance.now(),
        skippers: canvas.parentElement ?? window,
      });
      setWaiting(false);
    };
    let timer: ReturnType<typeof setTimeout> | undefined;
    const watch = new IntersectionObserver(
      ([seen]) => {
        clearTimeout(timer);
        if (seen?.isIntersecting) timer = setTimeout(leave, STAYS_MS);
      },
      { rootMargin: "0px 0px -35% 0px" },
    );
    watch.observe(place.current);
    return () => {
      clearTimeout(timer);
      watch.disconnect();
    };
  }, [isWaiting, thumbs, items, wall, stage]);
  return { place, isWaiting };
}
