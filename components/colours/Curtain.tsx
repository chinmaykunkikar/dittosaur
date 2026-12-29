import { useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import { prefersCalm } from "@/lib/motion";
import { hangCurtain } from "@/lib/wall/curtain";
import { PANEL, SLIDES_IN, WALL, WITH_PANEL } from "./layout";

export function Curtain({ hungAt }: { hungAt: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    if (canvas.current) return hangCurtain(canvas.current, hungAt, prefersCalm());
  }, [hungAt]);
  return (
    <div className={cn(WITH_PANEL, "absolute inset-0 z-3")}>
      <div className="relative min-h-0">
        <canvas ref={canvas} aria-hidden className={WALL} />
      </div>
      <div role="status" className={cn(PANEL, SLIDES_IN, "px-5 pt-5.5 phone:px-6")}>
        <p className="text-3xl font-bold text-balance">Reading the colours</p>
        <p className="pt-3 text-base text-pretty">The first time can take a few seconds.</p>
      </div>
    </div>
  );
}
