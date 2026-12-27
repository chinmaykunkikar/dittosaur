import { type RefObject, useLayoutEffect, useRef } from "react";
import type { Item } from "@/lib/search/stock";
import { sizeText, usesText } from "@/lib/search/wording";
import { clamp } from "@/lib/wall/lens";
import type { Wall } from "@/lib/wall/wall";

const GAP = 6;
const EDGE = 8;

type Props = { item: Item | null; wall: RefObject<Wall | null> };

export function HoverLabel({ item, wall }: Props) {
  const label = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const follow = () => {
      const el = label.current;
      const icon = item ? wall.current?.boxOf(item) : null;
      const area = el?.offsetParent?.getBoundingClientRect();
      if (!el || !icon || !area) return;
      const { offsetWidth, offsetHeight } = el;
      const centre = (icon.left + icon.right) / 2 - area.left;
      const left = clamp(centre - offsetWidth / 2, EDGE, area.width - offsetWidth - EDGE);
      const above = icon.top - area.top - offsetHeight - GAP;
      const top = above < EDGE ? icon.bottom - area.top + GAP : above;
      el.style.transform = `translate(${Math.round(left)}px,${Math.round(top)}px)`;
    };
    follow();
    window.addEventListener("scroll", follow, true);
    return () => window.removeEventListener("scroll", follow, true);
  }, [item, wall]);
  if (!item) return null;
  const { width, height } = item;
  const facts = [sizeText({ width, height }), usesText(item)].filter(Boolean).join(" · ");
  return (
    <div
      ref={label}
      aria-hidden
      className="pointer-events-none absolute top-0 left-0 z-12 max-w-90 bg-text px-2.5 pt-1.5 pb-2 text-sm leading-snug text-white"
    >
      <strong className="block truncate font-bold">{item.name}</strong>
      <span className="block truncate font-mono text-2xs text-white/75">
        {item.folders.join("/")}
      </span>
      <span className="block text-xs tabular-nums">{facts}</span>
    </div>
  );
}
