"use client";

import { useId, useRef } from "react";
import { usePullable } from "@/components/search/usePull";
import { cn } from "@/lib/cn";
import type { Plate } from "@/site/demo/sample";

export type Printed = { href: string; plate: Plate };

export function Print({ href, plate, ink }: Printed & { ink: string }) {
  const id = useId();
  const { x, y, side } = plate;
  const area = { x: x - side / 2, y: y - side / 2, width: side, height: side };
  return (
    <svg
      viewBox={`${area.x} ${area.y} ${side} ${side}`}
      aria-hidden="true"
      className="block size-full overflow-visible"
    >
      <mask id={id} maskUnits="userSpaceOnUse" className="mask-type-alpha" {...area}>
        <image href={href} x="0" y="0" width="1" height="1" />
      </mask>
      <rect {...area} mask={`url(#${id})`} className={ink} />
    </svg>
  );
}

const SHEET = "absolute inset-0 mix-blend-multiply will-change-transform";

type Props = { yours: Printed; theirs: Printed | null; landing: string; className?: string };

export function Poster({ yours, theirs, landing, className }: Props) {
  const top = useRef<HTMLDivElement>(null);
  const { slider } = usePullable("Pull the two icons apart", ({ x, y }) => {
    if (top.current) top.current.style.transform = `translate3d(${x}px,${y}px,0)`;
  });
  const mine = <Print {...yours} ink="fill-yours" />;
  if (!theirs) {
    return (
      <div className={cn("relative isolate", className)}>
        <div className={SHEET}>{mine}</div>
      </div>
    );
  }
  return (
    <div
      {...slider}
      className={cn(
        "relative isolate cursor-grab touch-pan-y select-none active:cursor-grabbing",
        className,
      )}
    >
      <div className={SHEET}>
        <Print {...theirs} ink="fill-theirs" />
      </div>
      <div ref={top} className={cn(SHEET, landing, "motion-reduce:animate-none")}>
        {mine}
      </div>
    </div>
  );
}
