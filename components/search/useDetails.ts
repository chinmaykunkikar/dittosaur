import { type RefObject, useLayoutEffect, useMemo, useState } from "react";
import type { Item } from "@/lib/search/stock";
import type { Scene, Search } from "@/lib/search/useSearch";
import { type FilterKey, filterOn, type View } from "@/lib/search/views";
import type { Wall } from "@/lib/wall/wall";

export type Details = {
  way: "start" | "wall" | "tile" | "list" | "answer";
  scene: Scene;
  item: Item | null;
};

type Seen = { peeked: View | null; shut: View | null };

export function detailsOf(scene: Scene): Details {
  const { view, chosen } = scene;
  if (view.type === "pick" && view.onWall) return { way: "wall", scene, item: view.item };
  if (view.type === "search" && chosen) return { way: "tile", scene, item: chosen };
  if (view.type === "filter") return { way: "list", scene, item: null };
  const isAnswer = view.type === "pick" || view.type === "check";
  return { way: isAnswer ? "answer" : "start", scene, item: null };
}

export function sheetOf(details: Details, { peeked, shut }: Seen): Details | null {
  const { way, scene } = details;
  const { view, laid } = scene;
  if (way === "wall") return details;
  if (way === "tile") return laid.groups && view === peeked ? details : null;
  return way === "start" || isSameView(view, shut) ? null : details;
}

function isSameView(view: View, other: View | null): boolean {
  if (view.type !== "pick" || other?.type !== "pick") return view === other;
  return view.item.id === other.item.id && view.onWall === other.onWall;
}

const find = (selector: string) => document.querySelector<HTMLElement>(selector);

function openerOf({ way, item }: Details): HTMLElement | null {
  if (way === "tile") return find(`#matches [data-tile="${item?.id}"]`);
  return find(way === "list" ? "[data-filter][aria-pressed=true]" : "#wall");
}

function goInside() {
  requestAnimationFrame(() => find("#details [data-file]")?.focus({ preventScroll: true }));
}

type Options = {
  isPhone: boolean;
  search: Search;
  wall: RefObject<Wall | null>;
};

export function useDetails({ isPhone, search, wall }: Options) {
  const { scene } = search;
  const { view, trail, laid } = scene;
  const under = trail.at(-2) ?? null;
  const [peeked, setPeeked] = useState<View | null>(null);
  const [shut, setShut] = useState<View | null>(null);
  const details = useMemo(() => detailsOf(scene), [scene]);
  const sheet = useMemo(
    () => (isPhone ? sheetOf(details, { peeked, shut }) : null),
    [isPhone, details, peeked, shut],
  );

  useLayoutEffect(() => {
    const box = document.getElementById("details");
    if (!box || !sheet?.item) return;
    const { way, item } = sheet;
    const watch = new ResizeObserver(() => {
      if (way === "wall") wall.current?.liftAbove(item, window.innerHeight - box.offsetHeight);
      else openerOf(sheet)?.scrollIntoView({ block: "nearest" });
    });
    watch.observe(box);
    return () => watch.disconnect();
  }, [sheet, wall]);

  const pick = (item: Item) => {
    find("#wall")?.focus({ preventScroll: true });
    void search.pick(item, { onWall: true });
  };

  const fromAfar = (item: Item) => {
    wall.current?.goTo(item);
    pick(item);
  };

  const peek = () => {
    setShut(null);
    if (view.type === "search") setPeeked(view);
  };

  const showList = () => {
    setShut(null);
    if (view.type !== "pick") return;
    search.back();
    find("[data-filter][aria-pressed=true]")?.focus();
  };

  return {
    details,
    sheet,
    pick,
    peek,
    fromAfar,
    enter(item: Item) {
      const isOpenOnWall = details.way === "wall" && details.item === item;
      if (!laid.groups && !isOpenOnWall) {
        fromAfar(item);
        return;
      }
      peek();
      goInside();
    },
    forget() {
      setPeeked(null);
      setShut((was) => (was?.type === "pick" ? null : was));
    },
    back: under?.type === "filter" && under !== shut ? showList : null,
    reopen(key: FilterKey): boolean {
      const isHidden = isPhone && view.type !== "search" && sheet?.way !== "list";
      if (!isHidden || filterOn(trail) !== key) return false;
      showList();
      return true;
    },
    letGo(isByKey = false): boolean {
      const open = isPhone ? sheet : details;
      if (!open || (!isPhone && open.way !== "wall")) return false;
      if (document.activeElement?.closest("#details")) {
        openerOf(open)?.focus({ preventScroll: true });
      }
      if (open.way === "tile") setPeeked(null);
      else setShut(open.way === "wall" ? under : view);
      if (open.way === "wall") {
        search.back();
        if (isByKey && open.item) wall.current?.goTo(open.item);
      }
      return true;
    },
  };
}
