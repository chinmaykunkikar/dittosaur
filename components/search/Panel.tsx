"use client";

import { useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import type { Copied } from "@/lib/hooks/useCopying";
import type { Reach } from "@/lib/indexer/reach";
import { EASE_OUT_EXPO, prefersCalm } from "@/lib/motion";
import { previewUrl } from "@/lib/search/preview";
import type { SAMPLES } from "@/lib/search/samples";
import type { Item, Stock } from "@/lib/search/stock";
import type { Scene } from "@/lib/search/useSearch";
import { copiesOf, type View } from "@/lib/search/views";
import { matchHeadline, pickHeadline } from "@/lib/search/wording";
import type { Stop } from "@/lib/tidy/round";
import type { CopySet } from "@/lib/tidy/status";
import { Band } from "./Band";
import { Checked } from "./Checked";
import { FileCard } from "./FileCard";
import { FLIGHT_MS, flyFromWall, type Spot } from "./flight";
import { Ledger } from "./Ledger";
import { NewFile } from "./NewFile";
import { Overlay, STAGE, type TakeOff } from "./Overlay";
import { type Half, SideBySide } from "./SideBySide";
import { Start } from "./Start";
import { ItemThumb, Thumb } from "./Thumb";

export type PanelProps = {
  scene: Scene;
  stock: Stock;
  sets: CopySet[] | undefined;
  label: string;
  project: string;
  reach: Reach | null;
  problem: string | null;
  checking: boolean;
  copied: Copied | null;
  origin: (id: number) => Spot | null;
  onCopyText: (text: string) => void;
  onOpen: (item: Item) => void;
  onTidy: (stop: Stop) => void;
  say: (text: string) => void;
  onChooseFile: () => void;
  onSample: (sample: (typeof SAMPLES)[number]) => void;
  where: string;
};

const pastedIn = (view: View) => (view.type === "check" ? view.check.picture.url : null);

export function keyOf(view: View): string {
  if (view.type === "pick") return `pick ${view.item.id}`;
  return pastedIn(view) ?? view.type;
}

export function useTakeOff({ scene, origin }: PanelProps): TakeOff {
  const flown = useRef<string | null>(null);
  const { view, chosen, laid } = scene;
  const pasted = pastedIn(view);
  return {
    from: () => {
      if (pasted === null || pasted === flown.current) return null;
      if (chosen && chosen === laid.first) return origin(chosen.id);
      flown.current = pasted;
      return null;
    },
    onLanded: () => {
      flown.current = pasted;
    },
  };
}

export function Panel(props: PanelProps) {
  const { scene, stock, sets, label, onOpen, onTidy, say } = props;
  const { view, chosen } = scene;
  const takeOff = useTakeOff(props);
  if (view.type === "filter") {
    return (
      <Ledger
        key={`${scene.kind} ${view.key}`}
        filter={view.key}
        kind={scene.kind}
        stock={stock}
        sets={sets}
        label={label}
        onOpen={onOpen}
        onTidy={onTidy}
        say={say}
      />
    );
  }
  if (view.type === "all" || (view.type === "search" && !chosen)) {
    const isHome = view.type === "all";
    return <Start {...props} kind={scene.kind} isHome={isHome} onChoose={props.onChooseFile} />;
  }
  return <Answer key={keyOf(view)} {...props} takeOff={takeOff} />;
}

type HeadlineProps = Pick<PanelProps, "scene" | "project" | "stock" | "where">;

export function answerIn(scene: Scene) {
  const { kind, view, chosen } = scene;
  const match = view.type === "check" ? view.check.match : null;
  return {
    halves: kind === "picture" ? halvesOf(scene) : [],
    place: match?.place ?? null,
    isUnsure: match !== null && match.kind !== "same" && match.kind !== "near",
    isOpened: view.type === "pick" && view.item === chosen,
  };
}

export function Headline({ scene, project, stock, where }: HeadlineProps) {
  const { kind, view, laid } = scene;
  if (view.type === "check") {
    const hasNearest = Boolean(laid.groups?.length);
    return <Band headline={matchHeadline(view.check.match, project, hasNearest)} />;
  }
  if (view.type !== "pick") return null;
  const copies = copiesOf(view.item, stock).length;
  const isNear = view.near !== null;
  const groups = laid.groups ?? [];
  return <Band headline={pickHeadline(copies, groups, isNear, kind, project, where)} />;
}

function Answer({ takeOff, ...props }: PanelProps & { takeOff: TakeOff }) {
  const { scene, stock, origin, reach, where } = props;
  const { kind, view, laid, chosen, inks } = scene;
  const { halves, place, isUnsure, isOpened } = answerIn(scene);
  const box = useRef<HTMLElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: each new view starts at the top
  useLayoutEffect(() => {
    if (box.current) box.current.scrollTop = 0;
  }, [view]);

  return (
    <section
      ref={box}
      className="flex h-full max-h-[52dvh] flex-col overflow-auto [scrollbar-color:var(--color-border)_transparent] [scrollbar-width:thin] phone:max-h-none"
    >
      <Headline {...props} />
      {inks ? <Overlay inks={inks} takeOff={takeOff} /> : null}
      {halves.length > 0 ? <SideBySide halves={halves} /> : null}
      {!inks && chosen && halves.length === 0 ? (
        <Portrait
          key={chosen.id}
          item={chosen}
          from={() => (view.type === "pick" ? origin(chosen.id) : null)}
        />
      ) : null}
      {inks?.theirs && chosen ? <Sides {...props} chosen={chosen} /> : null}
      {chosen ? <FileCard {...props} item={chosen} opened={isOpened} /> : null}
      {!chosen && laid.groups?.length ? (
        <p className="px-5 py-4.5 text-md phone:px-6">
          Pick one {where} to {kind === "icon" ? "lay it over" : "see it next to"} yours.
        </p>
      ) : null}
      {place ? <NewFile {...props} place={place} alone={!chosen} /> : null}
      {isUnsure ? (
        <div className="border-t border-border px-5 py-4.5 text-sm text-text-3 phone:px-6">
          <Checked stock={stock} kind={kind} reach={reach} />
        </div>
      ) : null}
    </section>
  );
}

function halfOf(title: string, item: Item): Half {
  const { name, pale, width, height, size } = item;
  return { title, name, src: previewUrl(item), pale, width, height, size };
}

function halvesOf({ view, chosen }: Scene): Half[] {
  if (view.type === "check") {
    const { picture, match } = view.check;
    const { pale, width, height } = match;
    const name = picture.name ?? "Pasted";
    const mine = { title: "Yours", name, src: picture.url, pale, width, height };
    return chosen ? [mine, halfOf("In project", chosen)] : [mine];
  }
  if (view.type !== "pick" || !chosen || chosen.id === view.item.id) return [];
  return [halfOf("Picked", view.item), halfOf("Compared", chosen)];
}

export function Portrait({ item, from }: { item: Item; from: () => Spot | null }) {
  const box = useRef<HTMLDivElement>(null);
  const start = useRef(from);
  useLayoutEffect(() => {
    const image = box.current?.firstElementChild;
    const from = start.current();
    if (!image || !from || prefersCalm()) return;
    return flyFromWall({
      target: image,
      ghost: image.cloneNode(true) as HTMLElement,
      from,
      duration: FLIGHT_MS,
      easing: EASE_OUT_EXPO,
    });
  }, []);
  return (
    <div ref={box} className={STAGE}>
      <Thumb
        src={previewUrl(item)}
        pale={item.pale}
        className={
          item.kind === "icon"
            ? "size-25 phone:size-39 low:phone:size-34 short:phone:size-25"
            : "h-32 w-72 phone:h-54 phone:w-88 low:phone:h-46 short:phone:h-32"
        }
      />
    </div>
  );
}

export function Sides({ scene, chosen }: Pick<PanelProps, "scene"> & { chosen: Item }) {
  const { view } = scene;
  const picture = view.type === "check" ? view.check.picture : null;
  return (
    <div className="grid flex-none grid-cols-2 border-y border-border bg-surface">
      {view.type === "check" ? (
        <Side title="Yours" name={picture?.name ?? "Pasted"} dot="bg-yours">
          <Thumb src={view.check.picture.url} pale={view.check.match.pale} className="size-8" />
        </Side>
      ) : null}
      {view.type === "pick" ? (
        <Side title="Picked" name={view.item.name} dot="bg-yours">
          <ItemThumb item={view.item} className="size-8" />
        </Side>
      ) : null}
      <Side
        title={view.type === "check" ? "In project" : "Compared"}
        name={chosen.name}
        dot="bg-theirs"
      >
        <ItemThumb item={chosen} className="size-8" />
      </Side>
    </div>
  );
}

type SideProps = { title: string; name: string; dot: string; children: React.ReactNode };

function Side({ title, name, dot, children }: SideProps) {
  return (
    <figure className="flex min-w-0 items-center gap-3 py-2.5 pr-3 pl-3.5 first:pl-5 phone:first:pl-6">
      <span className="grid size-11 flex-none place-items-center bg-sunken">{children}</span>
      <figcaption className="min-w-0 leading-tight font-bold">
        <i className={cn("mr-1.5 inline-block size-2.5 rounded-full", dot)} />
        {title}
        <span className="block truncate text-xs font-medium">{name}</span>
      </figcaption>
    </figure>
  );
}
