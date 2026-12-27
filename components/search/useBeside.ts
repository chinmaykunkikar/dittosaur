import { type RefObject, useLayoutEffect, useMemo, useState } from "react";
import type { Item } from "@/lib/search/stock";
import type { Scene, Search } from "@/lib/search/useSearch";
import { type FilterKey, filterOn, type View } from "@/lib/search/views";
import type { Wall } from "@/lib/wall/wall";

export type Pop = {
  way: "wall" | "tile" | "list" | "answer";
  scene: Scene;
  item: Item | null;
};

type Seen = { peeked: View | null; shut: View | null };

export function popFor(scene: Scene, { peeked, shut }: Seen, isPhone: boolean): Pop | null {
  const { view, laid, chosen } = scene;
  if (view.type === "pick" && view.onWall) return { way: "wall", scene, item: view.item };
  if (view.type === "search") {
    const isPeeked = laid.groups !== null && view === peeked;
    return isPeeked && chosen ? { way: "tile", scene, item: chosen } : null;
  }
  if (view === shut) return null;
  if (view.type === "filter") return { way: "list", scene, item: null };
  return isPhone && laid.groups ? { way: "answer", scene, item: null } : null;
}

const elementsOf = (...selectors: string[]) =>
  selectors.flatMap((selector) => document.querySelector<HTMLElement>(selector) ?? []);

export function openersOf({ way, item }: Pop): HTMLElement[] {
  if (way === "wall") return elementsOf("#wall", "[data-search]");
  if (way === "tile") return elementsOf(`#matches [data-tile="${item?.id}"]`, "[data-search]");
  return way === "list" ? elementsOf("[data-filter][aria-pressed=true]") : [];
}

type Options = {
  isOn: boolean;
  isPhone: boolean;
  search: Search;
  wall: RefObject<Wall | null>;
};

export function useBeside({ isOn, isPhone, search, wall }: Options) {
  const { scene } = search;
  const { view, trail, laid } = scene;
  const under = trail.at(-2) ?? null;
  const [peeked, setPeeked] = useState<View | null>(null);
  const [shut, setShut] = useState<View | null>(null);
  const pop = useMemo(
    () => (isOn ? popFor(scene, { peeked, shut }, isPhone) : null),
    [isOn, scene, peeked, shut, isPhone],
  );

  useLayoutEffect(() => {
    const sheet = document.getElementById("details");
    if (!isPhone || !sheet || !pop?.item) return;
    const { way, item } = pop;
    const watch = new ResizeObserver(() => {
      if (way === "wall") wall.current?.liftAbove(item, window.innerHeight - sheet.offsetHeight);
      else openersOf(pop)[0]?.scrollIntoView({ block: "nearest" });
    });
    watch.observe(sheet);
    return () => watch.disconnect();
  }, [isPhone, pop, wall]);

  const pick = (item: Item) => {
    document.getElementById("wall")?.focus({ preventScroll: true });
    void search.pick(item, true);
  };

  const fromAfar = (item: Item) => {
    wall.current?.goTo(item);
    pick(item);
  };

  const showList = () => {
    setShut(null);
    if (view.type !== "pick") return;
    search.back();
    document.querySelector<HTMLElement>("[data-filter][aria-pressed=true]")?.focus();
  };

  return {
    pop,
    pick,
    show(item: Item) {
      if (!isOn) return;
      setShut(null);
      if (view.type === "search" && laid.groups) setPeeked(view);
      else if (!laid.groups && pop?.item !== item) fromAfar(item);
    },
    forget: () => setPeeked(null),
    keep: () => setPeeked(view),
    fromAfar,
    back: under?.type === "filter" && under !== shut ? showList : null,
    reopen(key: FilterKey): boolean {
      const isHidden = isOn && view.type !== "search" && pop?.way !== "list";
      if (!isHidden || filterOn(trail) !== key) return false;
      showList();
      return true;
    },
    dismiss(isByKey = false): boolean {
      if (!pop) return false;
      const isInside = document.activeElement?.closest("#details");
      if (isInside) openersOf(pop)[0]?.focus({ preventScroll: true });
      if (pop.way === "tile") setPeeked(null);
      else setShut(pop.way === "wall" ? under : view);
      if (pop.way === "wall") {
        search.back();
        if (isByKey && pop.item) wall.current?.goTo(pop.item);
      }
      return true;
    },
  };
}

export type BesideState = ReturnType<typeof useBeside>;
