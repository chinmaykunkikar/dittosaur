"use client";

import { useLayoutEffect, useRef } from "react";
import { useBatches } from "@/lib/hooks/useBatches";
import { useCopying } from "@/lib/hooks/useCopying";
import type { Kind } from "@/lib/match/kind";
import type { Item, Stock } from "@/lib/search/stock";
import type { Scene } from "@/lib/search/useSearch";
import type { FilterKey, View } from "@/lib/search/views";
import { plural } from "@/lib/search/wording";
import { unusedBrief } from "@/lib/tidy/brief";
import { isLikely, isOpen, type Stop } from "@/lib/tidy/round";
import { type CopySet, isUnfinished } from "@/lib/tidy/status";
import { bestText, either } from "@/lib/tidy/wording";
import { sinceText } from "@/lib/time";
import { Act } from "../tidy/parts";
import { Band } from "./Band";
import { ItemThumb } from "./Thumb";

type Row = { item: Item; note: string };

const leftAt = new WeakMap<View, { top: number; shown: number }>();

const folderOf = (item: Item) => item.place ?? item.folders.at(-1) ?? "";

function rowsFor(key: FilterKey, { unsettled, unused, fresh, copies }: Stock): Row[] {
  const byName = (a: Item, b: Item) => a.name.localeCompare(b.name);
  if (key === "fresh") {
    const isCopy = (item: Item) => (copies.get(item.hash)?.length ?? 0) > 1;
    return fresh.map((item) => ({ item, note: isCopy(item) ? "exact copy" : folderOf(item) }));
  }
  if (key === "unused") {
    return [...unused].sort(byName).map((item) => ({ item, note: folderOf(item) }));
  }
  return unsettled
    .flatMap((set) => {
      const [item] = set;
      return item ? [{ item, note: `${set.length} files`, many: set.length }] : [];
    })
    .sort((a, b) => b.many - a.many || byName(a.item, b.item));
}

function headlineFor(key: FilterKey, kind: Kind, rows: number, { stock, since }: Props) {
  if (key === "fresh") {
    return {
      tone: "plain" as const,
      title: plural(rows, `new ${kind}`),
      note: `Added ${sinceText(since, Date.now())}. Copies of what was already here come first.`,
    };
  }
  if (key === "copies") {
    return {
      tone: "plain" as const,
      title: `${plural(rows, kind)} saved more than once`,
      note:
        rows > 0
          ? `${plural(stock.repeated.length, "file")} in all. You choose which copy stays, and your agent does the rest.`
          : "There is nothing left to choose here.",
    };
  }
  return {
    tone: "plain" as const,
    title: `${plural(rows, kind)} with no reference`,
    note: "Dittosaur found no line in the code that leads to these images. A file can still be loaded some other way, so have your agent check them before you delete any.",
  };
}

type Props = {
  filter: FilterKey;
  scene: Scene;
  kind: Kind;
  stock: Stock;
  since: number;
  sets: CopySet[] | undefined;
  label: string;
  onOpen: (item: Item) => void;
  onTidy: (stop: Stop) => void;
  say: (text: string) => void;
};

export function Ledger(props: Props) {
  const { filter, scene, kind, stock, sets, label, onOpen, onTidy, say } = props;
  const { view } = scene;
  const rows = rowsFor(filter, stock);
  const box = useRef<HTMLDivElement>(null);
  const { shown, onScroll } = useBatches(rows.length, leftAt.get(view)?.shown);
  useLayoutEffect(() => {
    if (box.current) box.current.scrollTop = leftAt.get(view)?.top ?? 0;
  }, [view]);
  return (
    <div
      ref={box}
      onScroll={(e) => {
        onScroll(e);
        leftAt.set(view, { top: e.currentTarget.scrollTop, shown });
      }}
      className="min-h-0 overflow-auto [scrollbar-color:var(--color-border)_transparent] [scrollbar-width:thin]"
    >
      <Band isPageTitle headline={headlineFor(filter, kind, rows.length, props)}>
        {filter === "copies" ? <TidyButton sets={sets} onTidy={onTidy} /> : null}
        {filter === "unused" ? <AskButton label={label} rows={rows} say={say} /> : null}
      </Band>
      <div className="px-3 pt-2 pb-5">
        {rows.slice(0, shown).map(({ item, note }) => (
          <button
            key={item.id}
            type="button"
            title={item.path}
            onClick={() => onOpen(item)}
            className="grid w-full cursor-pointer grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-3 px-3 py-1.5 text-left hover:bg-sunken-2"
          >
            <ItemThumb item={item} className="size-8" />
            <strong className="truncate font-semibold">{item.name}</strong>
            <span className="max-w-32 truncate text-xs text-text-3 tabular-nums">{note}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

type TidyProps = { sets: CopySet[] | undefined; onTidy: (stop: Stop) => void };

function TidyButton({ sets = [], onTidy }: TidyProps) {
  const open = sets.filter(isOpen);
  const waiting = sets.filter(isUnfinished).length;
  const likely = open.filter(isLikely).length;
  const mixed = open.some(({ kind }) => kind === "icon") && open.some((s) => s.kind === "picture");
  let label = "Choose which ones stay";
  if (sets.length > open.length) label = "Continue";
  if (open.length === 0) label = `Hand over ${plural(waiting, "set")}`;
  if (sets.length > 0 && open.length + waiting === 0) return null;
  return (
    <>
      <div className="mt-4 flex flex-wrap gap-2">
        <Act main disabled={sets.length === 0} onClick={() => onTidy("next")}>
          {label}
        </Act>
        {likely > 1 ? <Act onClick={() => onTidy("best")}>{bestText(sets)}</Act> : null}
      </div>
      {open.length > 0 ? (
        <p className="mt-2 text-sm text-pretty text-text-3">
          {plural(open.length, "set")} to go{mixed ? ", pictures included" : ""}.
          {likely > 0 && likely < open.length
            ? ` The ${likely} likely ${either(likely, "one comes", "ones come")} first.`
            : ""}
        </p>
      ) : null}
    </>
  );
}

type AskProps = { label: string; rows: Row[]; say: (text: string) => void };

function AskButton({ label, rows, say }: AskProps) {
  const { copied, copy } = useCopying(say);
  const paths = rows.map(({ item }) => item.path);
  return (
    <Act
      main
      onClick={() => copy(unusedBrief(label, paths), "the instructions for your agent")}
      className="mt-4"
    >
      {copied?.done ?? "Copy instructions for your agent"}
    </Act>
  );
}
