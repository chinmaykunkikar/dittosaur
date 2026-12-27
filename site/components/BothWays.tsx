"use client";

import {
  type KeyboardEvent,
  type RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { IconWall } from "@/components/search/IconWall";
import { cn } from "@/lib/cn";
import { useStock, useThumbs } from "@/lib/queries/stock";
import type { Item, Stock } from "@/lib/search/stock";
import { stepFrom, WAYS, wallSpots } from "@/lib/search/useKeys";
import { usesText } from "@/lib/search/wording";
import { word } from "@/lib/tidy/wording";
import type { Wall } from "@/lib/wall/wall";
import { useDeparture } from "./useDeparture";

type Name = { id: number; name: string };

function useNear() {
  const place = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!place.current) return;
    const watch = new IntersectionObserver(
      ([seen]) => {
        if (seen?.isIntersecting) setNear(true);
      },
      { rootMargin: "600px" },
    );
    watch.observe(place.current);
    return () => watch.disconnect();
  }, []);
  return { place, near };
}

type Props = { names: Name[]; crosses: number[]; sourceId: number };

export function BothWays({ names, crosses, sourceId }: Props) {
  const { place, near } = useNear();
  const stage = useRef<HTMLCanvasElement>(null);
  const { data: stocks } = useStock(near ? sourceId : 0, true);
  const [lit, setLit] = useState(false);
  const [chosen, setChosen] = useState<Item | null>(null);
  const stock = stocks?.icon;
  const pick = useCallback(
    (id: number | null) => setChosen(id === null ? null : (stock?.byId.get(id) ?? null)),
    [stock],
  );
  return (
    <div ref={place} className="mt-20 wide:mt-28">
      <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-5">
        <h3 className="max-w-[30ch] text-3xl font-bold text-balance">
          The same {names.length} icons, as file names and as drawings
        </h3>
        <button
          type="button"
          aria-pressed={lit}
          onClick={() => setLit(!lit)}
          className="h-12 cursor-pointer bg-text px-5 text-md font-semibold text-white press hover:bg-text-2 focus-visible:-outline-offset-5 aria-pressed:bg-theirs"
        >
          {lit ? "Show every icon" : `Show the ${word(crosses.length)} crosses`}
        </button>
      </div>
      <div className="relative isolate mt-6 grid border border-border wide:grid-cols-2">
        <Names names={names} marked={lit ? crosses : []} chosen={chosen?.id} onPoint={pick} />
        <div className="relative h-[30rem] border-t border-border bg-surface wide:h-auto wide:border-t-0 wide:border-l">
          {stock && near ? (
            <Drawings
              stock={stock}
              sourceId={sourceId}
              lit={lit ? crosses : null}
              chosen={chosen}
              onChoose={setChosen}
              stage={stage}
            />
          ) : null}
        </div>
        <canvas
          ref={stage}
          aria-hidden
          className="pointer-events-none absolute inset-0 size-full"
        />
      </div>
      <Caption chosen={chosen} />
    </div>
  );
}

function Caption({ chosen }: { chosen: Item | null }) {
  return (
    <p className="mt-4 min-h-10 max-w-[80ch] text-sm text-text-3" role="status">
      {chosen ? (
        <>
          <code className="font-mono text-text wrap-anywhere">{chosen.path}</code>
          <span className="ml-3">{usesText(chosen)}</span>
        </>
      ) : (
        "Dittosaur sorts the drawings by shape, so icons that look alike sit close together. Pick one to see its path."
      )}
    </p>
  );
}

type NamesProps = {
  names: Name[];
  marked: number[];
  chosen: number | undefined;
  onPoint: (id: number | null) => void;
};

function Names({ names, marked, chosen, onPoint }: NamesProps) {
  return (
    <ol
      onPointerOver={(e) => {
        const id = (e.target as HTMLElement).dataset.id;
        if (id && e.pointerType !== "touch") onPoint(Number(id));
      }}
      onPointerLeave={() => onPoint(null)}
      className={cn(
        "relative z-1 columns-2 gap-x-3 overflow-hidden p-4 font-mono text-2xs leading-4 phone:columns-3 wide:p-5 full:columns-4",
        marked.length === 0 && "max-wide:h-90 max-wide:mask-b-from-80%",
      )}
    >
      {names.map(({ id, name }) => (
        <li
          key={id}
          data-id={id}
          className={cn(
            "truncate px-1",
            marked.length > 0 && !marked.includes(id) && "max-wide:hidden",
            marked.includes(id) && "bg-theirs text-white max-wide:text-md max-wide:leading-8",
            chosen === id && "bg-text text-white",
          )}
        >
          {name}
        </li>
      ))}
    </ol>
  );
}

type DrawingsProps = {
  stock: Stock;
  sourceId: number;
  lit: number[] | null;
  chosen: Item | null;
  onChoose: (item: Item | null) => void;
  stage: RefObject<HTMLCanvasElement | null>;
};

const ignore = () => {};

function Drawings({ stock, sourceId, lit, chosen, onChoose, stage }: DrawingsProps) {
  const wall = useRef<Wall | null>(null);
  const { data: thumbs } = useThumbs(sourceId);
  const { place, isWaiting } = useDeparture({
    wall,
    stage,
    items: stock.items,
    thumbs,
    isLit: lit !== null,
  });
  const keep = useMemo(
    () => (lit ? new Set(lit.flatMap((id) => stock.byId.get(id) ?? [])) : null),
    [lit, stock],
  );
  const onKeyDown = (e: KeyboardEvent) => {
    const engine = wall.current;
    const way = WAYS[e.key];
    if (!engine) return;
    if (e.key === "Enter" && engine.hovered) onChoose(engine.hovered);
    if (!way) return;
    e.preventDefault();
    const spots = wallSpots(stock, engine, keep);
    const to = stepFrom(engine.hovered ?? chosen, spots, way) ?? spots[0]?.item;
    if (to) engine.goTo(to);
  };
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the canvas inside takes the focus, this only hears its keys
    <div
      ref={place}
      onKeyDown={onKeyDown}
      className={cn("absolute inset-0", isWaiting && "opacity-0")}
    >
      <IconWall
        wall={wall}
        project="this project"
        kind="icon"
        items={stock.items}
        thumbs={thumbs}
        keep={keep}
        marked={chosen}
        covered={false}
        onPick={onChoose}
        onColumns={ignore}
      />
    </div>
  );
}
