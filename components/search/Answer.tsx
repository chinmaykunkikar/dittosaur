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
import { Act } from "../tidy/parts";
import { Band } from "./Band";
import { Checked } from "./Checked";
import { FileHead, FileMore } from "./FileCard";
import { FLIGHT_MS, flyFromWall, type Spot } from "./flight";
import { NewFile } from "./NewFile";
import { Overlay, STAGE, type TakeOff } from "./Overlay";
import { type Half, SideBySide } from "./SideBySide";
import { ItemThumb, Thumb } from "./Thumb";

export type SceneProps = {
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
  isSheet: boolean;
  onChooseFile: () => void;
  onSample: (sample: (typeof SAMPLES)[number]) => void;
};

const pastedIn = (view: View) => (view.type === "check" ? view.check.picture.url : null);

function keyOf(view: View): string {
  if (view.type === "pick") return `pick ${view.item.id}`;
  return pastedIn(view) ?? view.type;
}

function useTakeOff({ scene, origin }: SceneProps): TakeOff {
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

function answerIn(scene: Scene) {
  const { kind, view, chosen } = scene;
  const match = view.type === "check" ? view.check.match : null;
  return {
    halves: kind === "picture" ? halvesOf(scene) : [],
    place: match?.place ?? null,
    isUnsure: match !== null && match.kind !== "same" && match.kind !== "near",
    isOpened: view.type === "pick" && view.item === chosen,
  };
}

function Headline({ scene, project, stock, isSheet }: SceneProps) {
  const { kind, view, laid, chosen } = scene;
  if (view.type === "check") {
    const hasNearest = Boolean(laid.groups?.length);
    return <Band headline={matchHeadline(view.check.match, project, hasNearest)} />;
  }
  if (view.type !== "pick") return null;
  const copies = copiesOf(view.item, stock).length;
  const isNear = view.near !== null;
  const groups = laid.groups ?? [];
  const where = isSheet ? "above" : "on the left";
  const headline = pickHeadline(copies, groups, isNear, kind, project, where);
  const isCompared = chosen !== null && chosen !== view.item;
  const note = isCompared ? `Compared with ${chosen.name}.` : headline.note;
  return <Band headline={{ ...headline, note }} />;
}

type ComparedProps = Pick<SceneProps, "scene" | "origin"> & { takeOff: TakeOff };

function Compared({ scene, origin, takeOff }: ComparedProps) {
  const { view, chosen, inks } = scene;
  const { halves } = answerIn(scene);
  return (
    <>
      {inks ? <Overlay inks={inks} takeOff={takeOff} /> : null}
      {halves.length > 0 ? <SideBySide halves={halves} /> : null}
      {!inks && chosen && halves.length === 0 ? (
        <Portrait
          key={chosen.id}
          item={chosen}
          from={() => (view.type === "pick" ? origin(chosen.id) : null)}
        />
      ) : null}
      {inks?.theirs && chosen ? <Sides scene={scene} chosen={chosen} /> : null}
    </>
  );
}

export function Answer(props: SceneProps) {
  const { scene, stock, reach, isSheet, onOpen } = props;
  const { kind, view, laid, chosen } = scene;
  const { place, isUnsure, isOpened } = answerIn(scene);
  const takeOff = useTakeOff(props);
  return (
    <section
      key={keyOf(view)}
      className="min-h-0 overflow-auto [scrollbar-color:var(--color-border)_transparent] [scrollbar-width:thin]"
    >
      <Headline {...props} />
      <Compared {...props} takeOff={takeOff} />
      {chosen ? (
        <div className="flex flex-col items-start gap-4 px-5 pt-3.5 pb-5 phone:px-6 phone:pt-4.5 phone:pb-6">
          <FileHead {...props} item={chosen} />
          {isOpened ? null : <Act onClick={() => onOpen(chosen)}>Show similar</Act>}
          <FileMore {...props} item={chosen} />
        </div>
      ) : null}
      {!chosen && laid.groups?.length ? (
        <p className="px-5 py-4.5 text-md phone:px-6">
          Pick one {isSheet ? "above" : "on the left"} to{" "}
          {kind === "icon" ? "lay it over" : "see it next to"} yours.
        </p>
      ) : null}
      {place ? (
        <div className="border-t border-border px-5 py-4.5 phone:px-6">
          <NewFile {...props} place={place} alone={!chosen} />
        </div>
      ) : null}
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

type PortraitProps = { item: Item; from?: () => Spot | null };

export function Portrait({ item, from = () => null }: PortraitProps) {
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
            : "h-32 w-72 phone:h-54 phone:w-80 low:phone:h-46 short:phone:h-32"
        }
      />
    </div>
  );
}

function Sides({ scene, chosen }: Pick<SceneProps, "scene"> & { chosen: Item }) {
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
