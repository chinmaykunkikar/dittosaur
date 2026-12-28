"use client";

import { type MouseEvent, type PointerEvent, useEffect, useRef } from "react";
import type { Cast } from "@/site/stage/cast";
import { Engine } from "@/site/stage/engine";
import { guideNotches, whenStill } from "@/site/stage/notches";
import type { SceneName } from "@/site/stage/scenes";
import { SHEET, sheetSize } from "@/site/stage/sheet";
import { useShow } from "@/site/stage/show";

const READING_LINE = "-55% 0px -45% 0px";
const READING_LINE_COMPACT = "-72% 0px -28% 0px";
const TOUCH_STAYS_MS = 900;

function watchScenes(show: (scene: SceneName) => void): () => void {
  const compact = matchMedia("(width < 1001px)");
  let watch: IntersectionObserver | undefined;
  const start = () => {
    watch?.disconnect();
    watch = new IntersectionObserver(
      (sections) => {
        const read = sections.findLast(({ isIntersecting }) => isIntersecting);
        const scene = (read?.target as HTMLElement | undefined)?.dataset.scene;
        if (scene) show(scene as SceneName);
      },
      { rootMargin: compact.matches ? READING_LINE_COMPACT : READING_LINE },
    );
    for (const section of document.querySelectorAll("[data-scene]")) watch.observe(section);
  };
  start();
  compact.addEventListener("change", start);
  return () => {
    watch?.disconnect();
    compact.removeEventListener("change", start);
  };
}

function useEngine(cast: Cast) {
  const place = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const still = useRef<HTMLImageElement>(null);
  const engine = useRef<Engine | null>(null);
  const scene = useRef<SceneName>("hero");
  useEffect(() => {
    const stage = place.current;
    const picture = still.current;
    if (!stage || !canvas.current || !picture) return;
    const surface = canvas.current;
    let isLeft = false;
    const resized = new ResizeObserver(() => engine.current?.resize());
    const onScroll = () => engine.current?.wake();
    const stopWaiting = whenStill(() => engine.current?.go(scene.current));
    const stopWatching = watchScenes((next) => {
      scene.current = next;
      stage.dataset.shows = next;
      engine.current?.go(next);
    });
    const stopTelling = useShow.subscribe((show) => engine.current?.tell(show));
    const open = async () => {
      const { fontFamily } = getComputedStyle(stage);
      await Promise.all([
        picture.decode(),
        document.fonts.load(`700 20px ${fontFamily}`).catch(() => []),
      ]);
      const sheet = await createImageBitmap(picture);
      if (isLeft) return;
      const running = new Engine({ place: stage, canvas: surface, sheet }, cast);
      engine.current = running;
      running.open(scene.current, useShow.getState());
      resized.observe(stage);
    };
    open().catch(() => {});
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      isLeft = true;
      window.removeEventListener("scroll", onScroll);
      stopWaiting();
      resized.disconnect();
      stopWatching();
      stopTelling();
      engine.current?.destroy();
      engine.current = null;
    };
  }, [cast]);
  return { place, canvas, still, engine };
}

function useNotches(engine: ReturnType<typeof useEngine>["engine"]) {
  useEffect(
    () =>
      guideNotches((section) => {
        const ahead = document.querySelectorAll<HTMLElement>("[data-scene]")[section];
        if (ahead) engine.current?.goNow(ahead.dataset.scene as SceneName);
      }),
    [engine],
  );
}

function usePointer({ place, engine }: Pick<ReturnType<typeof useEngine>, "place" | "engine">) {
  const letGo = useRef<ReturnType<typeof setTimeout>>(undefined);
  const spotOf = (e: MouseEvent) => {
    const box = place.current?.getBoundingClientRect();
    return { x: e.clientX - (box?.left ?? 0), y: e.clientY - (box?.top ?? 0) };
  };
  const point = (e: PointerEvent) => {
    clearTimeout(letGo.current);
    engine.current?.pointAt(spotOf(e));
  };
  const leave = (e: PointerEvent) => {
    clearTimeout(letGo.current);
    const wait = e.pointerType === "touch" ? TOUCH_STAYS_MS : 0;
    letGo.current = setTimeout(() => engine.current?.pointAt(null), wait);
  };
  return {
    onPointerDown: point,
    onPointerMove: point,
    onPointerLeave: leave,
    onPointerCancel: leave,
    onClick: (e: MouseEvent) => {
      const pair = engine.current?.pairAt(spotOf(e));
      if (pair === null || pair === undefined) return;
      useShow.setState({ pair });
      document.getElementById("choose")?.scrollIntoView();
    },
  };
}

export function Stage({ cast }: { cast: Cast }) {
  const { place, canvas, still, engine } = useEngine(cast);
  const pointer = usePointer({ place, engine });
  useNotches(engine);
  const { width, height } = sheetSize(cast);
  return (
    <div
      ref={place}
      aria-hidden
      {...pointer}
      className="@container-size sticky top-0 z-2 h-(--stage) touch-pan-y overflow-hidden bg-sunken data-[shows^=pair]:cursor-pointer wide:col-start-2 wide:row-start-1"
    >
      {/* biome-ignore lint/performance/noImgElement: the stage draws from this file, so it must be the plain picture */}
      <img
        ref={still}
        src={`/demo/${SHEET.file}`}
        width={width}
        height={height}
        alt=""
        fetchPriority="high"
        className="absolute top-1/2 left-1/2 size-[100cqmin] -translate-1/2 object-cover object-top"
      />
      <canvas ref={canvas} className="absolute inset-0 size-full" />
    </div>
  );
}
