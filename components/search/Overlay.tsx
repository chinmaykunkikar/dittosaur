"use client";

import { useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import { EASE_IN_OUT, prefersCalm } from "@/lib/motion";
import { INK_SIDE, type Ink, printInk } from "@/lib/search/ink";
import type { Inks } from "@/lib/search/useSearch";
import { flyFromWall, type Spot } from "./flight";
import { usePullable } from "./usePull";

const FLIGHT_MS = 560;
const LIFT = 90;
const PUSH = 620;

export const STAGE =
  "relative isolate grid h-37.5 flex-none touch-none place-items-center overflow-hidden bg-surface phone:h-65 low:phone:h-56 short:phone:h-37.5";
const PRINT =
  "absolute top-2 left-[calc(50%-3.6875rem)] size-29.5 mix-blend-multiply phone:top-6.5 phone:left-[calc(50%-6.125rem)] phone:size-49 low:phone:top-4.5 low:phone:left-[calc(50%-5.375rem)] low:phone:size-43 short:phone:top-2 short:phone:left-[calc(50%-3.6875rem)] short:phone:size-29.5";
function Print({
  ink,
  colour,
  ref,
}: {
  ink: Ink;
  colour: string;
  ref?: React.Ref<HTMLCanvasElement>;
}) {
  const own = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const style = getComputedStyle(document.documentElement);
    if (own.current) printInk(own.current, ink, style.getPropertyValue(colour).trim());
  }, [ink, colour]);
  return (
    <canvas
      ref={(node) => {
        own.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      }}
      width={INK_SIDE}
      height={INK_SIDE}
      aria-hidden
      className={PRINT}
    />
  );
}

export type TakeOff = { from: () => Spot | null; onLanded: () => void };
type OverlayProps = { inks: Inks; takeOff: TakeOff };

export function Overlay({ inks: { mine, theirs }, takeOff }: OverlayProps) {
  if (!theirs) {
    return (
      <div className={STAGE}>
        <Print ink={mine} colour="--color-yours" />
      </div>
    );
  }
  return <Pair mine={mine} theirs={theirs} takeOff={takeOff} />;
}

function copyOf(print: HTMLCanvasElement): HTMLCanvasElement {
  const copy = document.createElement("canvas");
  copy.width = print.width;
  copy.height = print.height;
  copy.style.mixBlendMode = "multiply";
  copy.getContext("2d")?.drawImage(print, 0, 0);
  return copy;
}

function Pair({ mine, theirs, takeOff }: { mine: Ink; theirs: Ink; takeOff: TakeOff }) {
  const top = useRef<HTMLCanvasElement>(null);
  const under = useRef<HTMLCanvasElement>(null);
  const { slider, knock } = usePullable("Pull the two pictures apart", ({ x, y }) => {
    if (top.current) top.current.style.transform = `translate3d(${x}px,${y}px,0)`;
  });

  // biome-ignore lint/correctness/useExhaustiveDependencies: a flight starts or ends only when the match changes
  useLayoutEffect(() => {
    const from = takeOff.from();
    if (!under.current || !from || prefersCalm()) return;
    return flyFromWall({
      target: under.current,
      ghost: copyOf(under.current),
      from,
      duration: FLIGHT_MS,
      easing: EASE_IN_OUT,
      lift: LIFT,
      onLand: (dx, dy) => {
        const far = Math.hypot(dx, dy) || 1;
        takeOff.onLanded();
        knock((-dx / far) * PUSH, (-dy / far) * PUSH);
      },
    });
  }, [theirs]);

  return (
    <div
      {...slider}
      data-overlay
      className={cn(
        STAGE,
        "cursor-grab focus-visible:outline-2 focus-visible:-outline-offset-3 focus-visible:outline-accent active:cursor-grabbing",
      )}
    >
      <Print ref={under} ink={theirs} colour="--color-theirs" />
      <Print ref={top} ink={mine} colour="--color-yours" />
      <small className="pointer-events-none absolute inset-x-0 bottom-1.5 text-center text-xs text-text-3 phone:bottom-2">
        Drag to pull them apart
      </small>
    </div>
  );
}
