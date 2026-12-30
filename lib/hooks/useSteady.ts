"use client";

import { useEffect, useRef, useState } from "react";

const STILL_MS = 2000;
const IN_USE = "#wall, #details";
const EVENTS = ["pointermove", "keydown"] as const;

export function useSteady<T>(latest: T): T {
  const [shown, setShown] = useState(latest);
  const touchedAt = useRef(Number.NEGATIVE_INFINITY);

  useEffect(() => {
    const touch = ({ target }: Event) => {
      const isInUse = target instanceof Element && target.closest(IN_USE) !== null;
      if (isInUse) touchedAt.current = performance.now();
    };
    for (const type of EVENTS) window.addEventListener(type, touch, true);
    return () => {
      for (const type of EVENTS) window.removeEventListener(type, touch, true);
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
