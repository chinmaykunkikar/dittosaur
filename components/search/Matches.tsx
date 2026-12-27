"use client";

import { Component, createRef, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, CornerDownLeft, Delete } from "@/components/icons";
import { cn } from "@/lib/cn";
import type { Kind } from "@/lib/match/kind";
import { prefersCalm } from "@/lib/motion";
import type { Item } from "@/lib/search/stock";
import type { Scene } from "@/lib/search/useSearch";
import type { Group, View } from "@/lib/search/views";
import { plural } from "@/lib/search/wording";
import { flyTiles, type Spot, type Spots, tileSpots } from "./flight";
import { ItemThumb, Thumb } from "./Thumb";
import { Tile } from "./Tile";

type Props = {
  scene: Scene;
  leaving: boolean;
  columns: number;
  rowHeight: number;
  origin: (id: number) => Spot | null;
  onChoose: (item: Item) => void;
  onOpen: (item: Item) => void;
  onHome: () => void;
  onEmpty: () => void;
  onCover: (height: number) => void;
  onBack: () => void;
  strip?: ReactNode;
  isUnderSheet?: boolean;
  onShowKind: (kind: Kind) => void;
  checked: ReactNode;
};

export class Matches extends Component<Props> {
  private readonly box = createRef<HTMLElement>();

  componentDidMount() {
    this.arrive(new Map());
  }

  getSnapshotBeforeUpdate(before: Props): Spots | null {
    const { scene } = this.props;
    const same = before.scene.laid === scene.laid || !this.box.current;
    return same || !this.box.current ? null : tileSpots(this.box.current);
  }

  componentDidUpdate(before: Props, _state: unknown, spots: Spots | null) {
    if (spots) this.arrive(spots, before.scene.view === this.props.scene.view);
    if (this.props.leaving) this.props.onCover(0);
  }

  private arrive(before: Spots, still = false) {
    const box = this.box.current;
    const room = box?.parentElement?.clientHeight;
    if (!box || !room) return;
    const { columns, rowHeight, origin, onCover } = this.props;
    box.style.setProperty("--columns", String(columns));
    box.style.height = "";
    if (!still) box.scrollTop = 0;
    const rows = Math.ceil((box.scrollHeight - 14) / rowHeight);
    const height = Math.min(room, 14 + rows * rowHeight);
    box.style.height = `${height}px`;
    onCover(height);
    if (!still && !prefersCalm()) flyTiles(box, before, origin);
  }

  render() {
    const { scene, leaving, strip, isUnderSheet, checked } = this.props;
    const { onChoose, onOpen, onShowKind, onEmpty } = this.props;
    const { laid, chosen } = scene;
    const groups = laid.groups ?? [];
    return (
      // biome-ignore lint/a11y/useKeyWithClickEvents: Escape does the same from anywhere on the page
      <section
        ref={this.box}
        id="matches"
        aria-label="Matches"
        onClick={(e) => {
          const isControl = (e.target as Element).closest("button") !== null;
          if (!isControl && e.detail < 2) onEmpty();
        }}
        className={cn(
          "absolute inset-x-0 top-0 max-h-[calc(100%-var(--line,0rem))] overflow-auto bg-surface px-5 pb-2 [scrollbar-color:var(--color-border)_transparent] [scrollbar-width:thin] phone:max-h-[calc(100%-var(--line,2.25rem))]",
          leaving && "pointer-events-none opacity-0 transition-opacity duration-120",
          isUnderSheet && "scroll-pt-12 scroll-pb-[52dvh] pb-[52dvh]",
          strip && "scroll-pt-100 low:scroll-pt-75 [@media(max-height:560px)]:scroll-pt-15",
        )}
      >
        <About {...this.props} />
        {strip}
        {groups.length === 0 ? (
          <Nothing scene={scene} onShowKind={onShowKind}>
            {checked}
          </Nothing>
        ) : null}
        {groups.map((group) => (
          <Section key={group.title} group={group}>
            {group.items.map((item) => (
              <Tile
                key={item.id}
                item={item}
                lead={group.lead}
                mark={laid.mark}
                chosen={item === chosen}
                onChoose={onChoose}
                onOpen={onOpen}
              />
            ))}
          </Section>
        ))}
      </section>
    );
  }
}

function Section({ group, children }: { group: Group; children: ReactNode }) {
  return (
    <section className="mb-4.5">
      {group.title ? (
        <h2 className="mb-1.5 text-base font-bold">
          {group.title}
          <span className="ml-2 font-medium text-text-3 tabular-nums">{group.count}</span>
        </h2>
      ) : null}
      <div
        className={cn(
          "-mx-2 grid grid-cols-[repeat(var(--columns),minmax(0,1fr))] gap-1",
          group.lead && "phone:grid-cols-[repeat(auto-fill,minmax(9.375rem,1fr))]",
        )}
      >
        {children}
      </div>
    </section>
  );
}

function About({ scene, onChoose, onBack, onHome }: Props) {
  const { view, laid, trail } = scene;
  const title = (
    <h1 className="min-w-0 truncate text-lg font-bold group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">
      {laid.title}
    </h1>
  );
  return (
    <div className="sticky top-0 z-2 -mx-5 flex h-11.5 items-center gap-3 bg-surface px-5 phone:h-15">
      {view.type === "pick" ? (
        <button
          type="button"
          onClick={() => onChoose(view.item)}
          className="group flex min-w-0 cursor-pointer items-center gap-3 text-left"
        >
          <ItemThumb item={view.item} className="size-7 phone:size-9" />
          {title}
        </button>
      ) : null}
      {view.type === "check" ? (
        <Thumb
          src={view.check.picture.url}
          pale={view.check.match.pale}
          className="size-7 phone:size-9"
        />
      ) : null}
      {view.type === "pick" ? null : title}
      <div className="ml-auto flex flex-none">
        {trail.length > 1 ? <Way label="Back" onClick={onBack} /> : null}
        <Way label="All images" onClick={onHome} closes />
      </div>
    </div>
  );
}

type WayProps = { label: string; onClick: () => void; closes?: boolean };

function Way({ label, onClick, closes }: WayProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="press cursor-pointer px-2.5 py-1.5 text-base font-semibold hover:bg-sunken"
    >
      {label}
      {closes ? <Key>esc</Key> : null}
    </button>
  );
}

const DRAWN: Record<string, { Icon: typeof CornerDownLeft; name: string }> = {
  "↵": { Icon: CornerDownLeft, name: "Enter" },
  "⌫": { Icon: Delete, name: "Backspace" },
  "←": { Icon: ArrowLeft, name: "Left arrow" },
  "→": { Icon: ArrowRight, name: "Right arrow" },
};

function Cap({ sign }: { sign: string }) {
  const drawn = DRAWN[sign];
  if (!drawn) return sign;
  return (
    <>
      <drawn.Icon className="inline size-3 align-[-0.125em]" strokeWidth={2.5} />
      <span className="sr-only">{drawn.name}</span>
    </>
  );
}

export function Key({ children }: { children: string }) {
  return (
    <kbd className="ml-2 hidden px-1.5 pt-0.5 pb-1 font-sans text-xs leading-none font-semibold opacity-85 inset-ring-[1.5px] inset-ring-current phone:inline-block">
      <Cap sign={children} />
    </kbd>
  );
}

type NothingProps = {
  scene: Scene;
  onShowKind: (kind: Kind) => void;
  children: ReactNode;
};

function Nothing({ scene: { kind, view, laid }, onShowKind, children }: NothingProps) {
  const other = kind === "icon" ? "picture" : "icon";
  const elsewhere = laid.found?.[other] ?? 0;
  return (
    <div className="max-w-[46ch] pt-1 pb-5 text-lg text-pretty">
      {nothingText(view)}
      {elsewhere > 0 ? (
        <button
          type="button"
          onClick={() => onShowKind(other)}
          className="mt-3 block cursor-pointer font-bold underline decoration-2 underline-offset-4"
        >
          Show {plural(elsewhere, other)} with this name
        </button>
      ) : null}
      {view.type === "search" ? <div className="mt-3 text-base text-text-3">{children}</div> : null}
    </div>
  );
}

function nothingText(view: View): string {
  if (view.type === "search") return "Try another word, or paste a picture of it instead.";
  if (view.type === "check") return "Nothing in the project looks like this.";
  if (view.type === "pick" && !view.near) return "No copies or similar names.";
  return "No copies, look-alikes or similar names. This one stands alone.";
}
