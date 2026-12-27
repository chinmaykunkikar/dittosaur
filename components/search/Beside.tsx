import { type ReactNode, type RefObject, useLayoutEffect, useRef } from "react";
import { X } from "@/components/icons";
import { cn } from "@/lib/cn";
import type { Placement } from "@/lib/search/beside";

const CONTROLS = "button:not(:disabled), a[href]";

type Props = {
  place: (before: Placement | null) => Placement | null;
  from: () => HTMLElement[];
  label: string;
  isSheet: boolean;
  leaving: boolean;
  onClose: () => void;
  onBack?: (() => void) | null;
  children: ReactNode;
};

function settle(box: HTMLElement, { left, width, top, bottom, most, origin }: Placement) {
  const px = (value: number) => `${Math.round(value)}px`;
  Object.assign(box.style, {
    left: px(left),
    width: px(width),
    top: top === null ? "auto" : px(top),
    bottom: bottom === null ? "auto" : px(window.innerHeight - bottom),
    maxHeight: px(most),
    transformOrigin: origin,
  });
}

function useFollowing(place: Props["place"], isSheet: boolean) {
  const box = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    if (isSheet) {
      el.removeAttribute("style");
      return;
    }
    let last: Placement | null = null;
    const follow = () => {
      last = place(last);
      if (last) settle(el, last);
    };
    const scrolled = (e: Event) => {
      if (!el.contains(e.target as Node)) follow();
    };
    follow();
    const watch = new ResizeObserver(follow);
    for (const id of ["wall", "matches"]) {
      const watched = document.getElementById(id);
      if (watched) watch.observe(watched);
    }
    window.addEventListener("resize", follow);
    window.addEventListener("scroll", scrolled, true);
    return () => {
      watch.disconnect();
      window.removeEventListener("resize", follow);
      window.removeEventListener("scroll", scrolled, true);
    };
  }, [place, isSheet]);
  return box;
}

function useTabInto(box: RefObject<HTMLElement | null>, from: Props["from"]) {
  const came = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Tab" || e.defaultPrevented) return;
      const sources = from();
      const first = box.current?.querySelector<HTMLElement>(CONTROLS);
      const source = sources.find((el) => el === document.activeElement);
      const goesIn = !e.shiftKey && source !== undefined;
      const goesOut = e.shiftKey && document.activeElement === first;
      if (!first || (!goesIn && !goesOut)) return;
      e.preventDefault();
      if (source) came.current = source;
      const back = sources.find((el) => el === came.current) ?? sources[0];
      (goesIn ? first : back)?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [box, from]);
}

export function Beside(props: Props) {
  const { place, from, label, isSheet, leaving, onClose, onBack, children } = props;
  const box = useFollowing(place, isSheet);
  useTabInto(box, from);
  return (
    <aside
      ref={box}
      id="details"
      aria-label={label}
      inert={leaving}
      data-back={onBack ? true : undefined}
      className={cn(
        "group/beside fixed z-20 flex flex-col bg-sunken shadow-drawer [&_h1]:pr-9 [&_h2]:pr-9",
        isSheet
          ? "inset-x-0 bottom-0 max-h-[52dvh] animate-rise border-t border-border-2"
          : "animate-unfold border border-border-2",
        leaving && "pointer-events-none animate-leave",
      )}
    >
      {children}
      <div className="absolute top-1.5 right-1.5 z-2 flex items-center">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="h-8 cursor-pointer bg-sunken px-2 pb-0.5 text-sm font-semibold press hover:bg-border"
          >
            Back
          </button>
        ) : null}
        <button
          type="button"
          aria-label="Close"
          title="Close (Esc)"
          onClick={onClose}
          className="grid size-8 cursor-pointer place-items-center bg-sunken press hover:bg-border"
        >
          <X size={18} strokeWidth={2.25} aria-hidden />
        </button>
      </div>
    </aside>
  );
}
