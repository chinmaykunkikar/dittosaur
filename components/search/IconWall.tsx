"use client";

import {
  type ReactNode,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/cn";
import type { Kind } from "@/lib/match/kind";
import { prefersCalm } from "@/lib/motion";
import type { Item } from "@/lib/search/stock";
import { usesText } from "@/lib/search/wording";
import { tileColumns } from "@/lib/wall/layout";
import type { Thumbs } from "@/lib/wall/thumbs";
import { Wall } from "@/lib/wall/wall";

type Props = {
  wall: RefObject<Wall | null>;
  project: string;
  kind: Kind;
  items: Item[];
  thumbs: Thumbs | undefined;
  keep: Set<Item> | null;
  marked: Item | null;
  covered: boolean;
  onPick: (item: Item) => void;
  onEmpty?: () => void;
  onColumns: (columns: number) => void;
  foot?: (hovered: Item | null) => ReactNode;
  isUnderSheet?: boolean;
};

const LIT =
  "pointer-events-none absolute top-0 left-0 block opacity-0 data-[state=leaving]:transition-opacity data-[state=leaving]:duration-160 data-[state=leaving]:ease-linear data-[state=on]:opacity-100";

export function IconWall({
  wall,
  project,
  kind,
  items,
  thumbs,
  keep,
  marked,
  covered,
  onPick,
  onEmpty,
  onColumns,
  foot,
  isUnderSheet = false,
}: Props) {
  const scroll = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLCanvasElement>(null);
  const lit = useRef<HTMLCanvasElement>(null);
  const spare = useRef<HTMLCanvasElement>(null);
  const ring = useRef<HTMLElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  const glass = useRef<HTMLCanvasElement>(null);
  const [hovered, setHovered] = useState<Item | null>(null);

  useLayoutEffect(() => {
    const parts = {
      scroll: scroll.current as HTMLDivElement,
      grid: grid.current as HTMLCanvasElement,
      lit: [lit.current, spare.current] as [HTMLCanvasElement, HTMLCanvasElement],
      ring: ring.current as HTMLElement,
      lens: lens.current as HTMLDivElement,
      glass: glass.current as HTMLCanvasElement,
    };
    const engine = new Wall({ parts, items, calm: prefersCalm(), onHover: setHovered });
    wall.current = engine;
    onColumns(tileColumns(parts.scroll.clientWidth));
    const watch = new ResizeObserver(() => {
      engine.resize();
      onColumns(tileColumns(parts.scroll.clientWidth));
    });
    watch.observe(parts.scroll);
    return () => {
      watch.disconnect();
      engine.destroy();
      wall.current = null;
    };
  }, [items, onColumns, wall]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new engine needs its images again
  useEffect(() => {
    if (thumbs) wall.current?.show(thumbs);
  }, [thumbs, items]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new engine starts with everything lit
  useLayoutEffect(() => {
    wall.current?.lookAway();
    wall.current?.light(keep);
  }, [keep, items]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new engine starts unmarked
  useLayoutEffect(() => {
    wall.current?.mark(marked);
  }, [marked, items]);

  return (
    <>
      <div
        ref={scroll}
        onScroll={() => wall.current?.scrolled()}
        className="absolute inset-0 bottom-[var(--line,0rem)] overflow-auto [scrollbar-color:var(--color-border)_transparent] [scrollbar-width:thin] phone:bottom-[var(--line,2.25rem)]"
      >
        <div className={cn("relative", isUnderSheet && "pb-[52dvh]")}>
          {/* biome-ignore lint/a11y/noInteractiveElementToNoninteractiveRole: arrow keys move between the drawn icons, so screen readers must pass them through */}
          <canvas
            ref={grid}
            id="wall"
            tabIndex={covered ? -1 : 0}
            role="application"
            aria-label={`Every ${kind} in ${project}. Arrow keys move, Enter opens.`}
            onPointerMove={(e) => {
              if (e.pointerType !== "touch") wall.current?.point(e.clientX, e.clientY);
            }}
            onPointerLeave={() => wall.current?.lookAway()}
            onClick={(e) => {
              const item = wall.current?.itemAt(e.clientX, e.clientY);
              if (item) onPick(item);
              else onEmpty?.();
            }}
            className="block transition-opacity duration-200 ease-linear outline-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent data-[dim=true]:opacity-13 data-[away=true]:opacity-0 data-away:transition-none"
          />
          <canvas ref={lit} aria-hidden className={LIT} />
          <canvas ref={spare} aria-hidden className={LIT} />
          <i
            ref={ring}
            hidden
            className="pointer-events-none absolute top-0 left-0 border-2 border-accent"
          />
        </div>
      </div>
      <div
        ref={lens}
        aria-hidden
        className="pointer-events-none invisible absolute inset-0 bottom-[var(--line,0rem)] z-1 overflow-hidden data-[on=true]:visible phone:bottom-[var(--line,2.25rem)]"
      >
        <canvas ref={glass} className="absolute top-0 left-0" />
      </div>
      {foot?.(hovered) ?? (
        <HoverLine kind={kind} item={hovered} ready={thumbs !== undefined && items.length > 0} />
      )}
    </>
  );
}

type HoverLineProps = { kind: Kind; item: Item | null; ready: boolean };

function HoverLine({ kind, item, ready }: HoverLineProps) {
  return (
    <p
      className={cn(
        "absolute inset-x-0 bottom-0 hidden h-9 items-center gap-3 whitespace-nowrap border-t border-border bg-surface px-5 text-sm text-text-3 phone:flex",
        item && "z-12",
      )}
    >
      {item ? (
        <>
          <strong className="font-bold text-text">{item.name}</strong>
          <span className="min-w-0 truncate font-mono text-2xs">{item.folders.join("/")}</span>
          <span className="ml-auto tabular-nums">{usesText(item)}</span>
        </>
      ) : null}
      {!item && ready
        ? `Point at ${kind === "icon" ? "an icon" : "a picture"} for its name, click it to see where it’s used`
        : null}
    </p>
  );
}
