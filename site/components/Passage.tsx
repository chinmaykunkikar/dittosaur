import type { ReactNode } from "react";
import { Dinosaurs } from "@/components/Mark";
import { cn } from "@/lib/cn";

const CROSS = "M18 6 6 18M6 6l12 12";
const STAR =
  "M12.729,1.2l3.346,6.629,6.44.638a.805.805,0,0,1,.5,1.374l-5.3,5.253,1.965,7.138a.813.813,0,0,1-1.151.935L12,19.934,5.48,23.163a.813.813,0,0,1-1.151-.935L6.294,15.09.99,9.837a.805.805,0,0,1,.5-1.374l6.44-.638L11.271,1.2A.819.819,0,0,1,12.729,1.2Z";

type Props = { children: ReactNode; className: string };

function Passage({ children, className }: Props) {
  return (
    <div
      className={cn(
        "pointer-events-none relative z-10 -mb-px hidden h-[140lvh] passes driven:block",
        className,
      )}
    >
      <svg
        viewBox="-50 -50 100 100"
        aria-hidden="true"
        preserveAspectRatio="xMidYMid slice"
        className="sticky top-0 h-lvh w-full overflow-hidden"
      >
        {children}
      </svg>
    </div>
  );
}

export function ThroughTheCross() {
  return (
    <Passage className="-mt-[25lvh]">
      <g className="pointer-events-auto grows [--full:29]">
        <path
          d={CROSS}
          transform="scale(1.3) translate(-12 -12)"
          className="fill-none stroke-yours stroke-2"
          strokeLinecap="round"
        />
      </g>
    </Passage>
  );
}

export function ThroughTheStar() {
  return (
    <Passage className="-mt-[40lvh]">
      <g className="pointer-events-auto grows [--full:15]">
        <path d={STAR} transform="scale(0.8) translate(-12 -12.6)" className="fill-theirs" />
      </g>
    </Passage>
  );
}

export function ThroughTheDinosaurs() {
  return (
    <Passage className="-mt-[40lvh]">
      <g className="pointer-events-auto grows [--full:22]">
        <g transform="scale(0.2) translate(-61 -64)">
          <Dinosaurs />
        </g>
      </g>
    </Passage>
  );
}
