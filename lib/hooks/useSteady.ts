"use client";

import { useEffect, useRef, useState } from "react";

const STILL_MS = 2000;
const WALL_EVENTS = ["pointermove", "keydown"] as const;

export function useSteady<T>(latest: T): T {
  const [shown, setShown] = useState(latest);
  const touchedAt = useRef(Number.NEGATIVE_INFINITY);

  useEffect(() => {
    const touch = ({ target }: Event) => {
      if (target instanceof Element && target.id === "wall") touchedAt.current = performance.now();
    };
    for (const type of WALL_EVENTS) window.addEventListener(type, touch, true);
    return () => {
      for (const type of WALL_EVENTS) window.removeEventListener(type, touch, true);
    };
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const swap = () => {
      const wait = touchedAt.current + STILL_MS - performance.now();
      if (wait > 0) timer = setTimeout(swap, wait);
      else setShown(() => latest);
    };
    swap();
    return () => clearTimeout(timer);
  }, [latest]);

  return shown;
}
