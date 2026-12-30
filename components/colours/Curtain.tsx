import { useLayoutEffect, useRef } from "react";
import { prefersCalm } from "@/lib/motion";
import { hangCurtain } from "@/lib/wall/curtain";
import { WALL } from "../layout";

export function Curtain({ hungAt }: { hungAt: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    if (canvas.current) return hangCurtain(canvas.current, hungAt, prefersCalm());
  }, [hungAt]);
  return (
    <div className="absolute inset-0 z-3 max-phone:bottom-[46dvh]">
      <canvas ref={canvas} aria-hidden className={WALL} />
    </div>
  );
}

export function ReadingColours() {
  return (
    <div role="status" className="px-5 pt-5.5 phone:px-6">
      <p className="text-3xl font-bold text-balance">Reading the colours</p>
      <p className="pt-3 text-base text-pretty">The first time can take a few seconds.</p>
    </div>
  );
}
