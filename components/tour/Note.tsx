import { type ReactNode, useLayoutEffect, useRef } from "react";
import { Dinosaurs, FRAME } from "@/components/Mark";
import { cn } from "@/lib/cn";
import { placeNote, type Side } from "@/lib/tour/place";
import type { NoteText, Step } from "@/lib/tour/steps";
import type { Anchor } from "./anchors";

const DINOSAUR_AT: Partial<Record<Step, string>> = {
  answer: "phone:right-4 phone:left-auto",
  copies: "max-phone:left-24 max-[360px]:left-14",
};

const ARROWS: Record<Side, string> = {
  above: "-bottom-1.5 left-(--arrow) -translate-x-1/2",
  below: "-top-1.5 left-(--arrow) -translate-x-1/2",
  left: "-right-1.5 top-(--arrow) -translate-y-1/2",
  right: "-left-1.5 top-(--arrow) -translate-y-1/2",
};

function useAnchored({ side, fromStart, find }: Anchor, isLeaving: boolean) {
  const box = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || isLeaving) return;
    const follow = () => {
      const target = find();
      el.hidden = target === null;
      if (!target) return;
      const size = { width: el.offsetWidth, height: el.offsetHeight };
      const room = { width: window.innerWidth, height: window.innerHeight };
      const { left, top, arrow } = placeNote(target, size, room, { side, fromStart });
      el.style.left = `${Math.round(left)}px`;
      el.style.top = `${Math.round(top)}px`;
      el.style.setProperty("--arrow", `${Math.round(arrow)}px`);
    };
    follow();
    const watch = new ResizeObserver(follow);
    watch.observe(el);
    for (const id of ["wall", "matches", "details"]) {
      const watched = document.getElementById(id);
      if (watched) watch.observe(watched);
    }
    window.addEventListener("resize", follow);
    window.addEventListener("scroll", follow, true);
    return () => {
      watch.disconnect();
      window.removeEventListener("resize", follow);
      window.removeEventListener("scroll", follow, true);
    };
  }, [side, fromStart, find, isLeaving]);
  return box;
}

type Props = {
  anchor: Anchor;
  text: NoteText;
  count: string;
  isLeaving: boolean;
  step: Step;
  children: ReactNode;
};

export function Note({ anchor, text, count, step, isLeaving, children }: Props) {
  const box = useAnchored(anchor, isLeaving);
  return (
    <aside
      ref={box}
      data-tour
      aria-label={`Tour, ${count}`}
      inert={isLeaving}
      className={cn(
        "fixed isolate z-25 w-85 animate-appear max-phone:w-[calc(100vw-1.5rem)] phone:max-w-[calc(100vw-23rem)]",
        step === "answer" && "phone:w-110",
        isLeaving && "pointer-events-none animate-leave",
      )}
    >
      <svg
        viewBox={FRAME}
        aria-hidden="true"
        className={cn(
          "absolute bottom-full left-4 -z-1 h-9.5 w-auto animate-peek overflow-visible",
          DINOSAUR_AT[step],
        )}
      >
        <g className="*:stroke-white" strokeWidth={12} strokeLinejoin="round">
          <Dinosaurs />
        </g>
        <Dinosaurs />
      </svg>
      <i className={cn("absolute size-3.5 rotate-45 bg-text", ARROWS[anchor.side])} />
      <div className="relative bg-text px-4.5 pt-4 pb-4.5 text-white shadow-drawer">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-xl font-bold text-balance">{text.title}</h2>
          <span className="flex-none text-xs text-white/75 tabular-nums">{count}</span>
        </div>
        <p className="mt-1.5 text-base text-pretty text-white/85">{text.body}</p>
        <div className="mt-3.5 flex flex-wrap items-center gap-x-4.5 gap-y-2">{children}</div>
      </div>
    </aside>
  );
}

type ActionProps = { label: string; main?: boolean; picture?: string; onClick: () => void };

export function NoteAction({ label, main, picture, onClick }: ActionProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex cursor-pointer items-center gap-2 text-base focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-white",
        main
          ? "bg-white px-3.5 pt-2 pb-2.5 font-bold text-text press hover:bg-sunken-2"
          : "py-1 font-semibold text-white underline decoration-white/40 decoration-2 underline-offset-4 hover:decoration-white",
      )}
    >
      {label}
      {picture ? (
        // biome-ignore lint/performance/noImgElement: an inline svg string, not a page image
        <img
          src={`data:image/svg+xml,${encodeURIComponent(picture)}`}
          alt=""
          className="size-4.5"
        />
      ) : null}
    </button>
  );
}
