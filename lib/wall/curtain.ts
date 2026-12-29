import { inOut, out, part } from "@/lib/motion";
import { token } from "./token";
import type { Box } from "./treemap";

export type Arrival = { at: number; hungAt: number | null };
type Size = { width: number; height: number };

const HANG = 420;
const HANG_SPREAD = 260;
const DYE = 90;
const DROP = 520;
const DROP_SPREAD = 420;
const FOLD_AT = 640;
const FOLD = 760;
const FOLD_SPREAD = 340;
const THREADS = 160;
const SEAM = 0.5;

export const CURTAIN_MS = FOLD_AT + FOLD_SPREAD + FOLD;

function hanging(along: number, now: number): number {
  const sway =
    0.3 + 0.1 * Math.sin(along * 7.5 - now * 0.0034) + 0.035 * Math.sin(along * 19 + now * 0.0026);
  return sway * out(part(now, along * HANG_SPREAD, HANG));
}

const creaseAt = (along: number, now: number) =>
  0.5 + 0.5 * Math.sin(along * 74 + Math.sin(along * 9) * 3 - now * 0.0011);

export type Stripe = Box & { hung: number; dye: number; fold: number };

export function stripeAt(
  index: number,
  count: number,
  { width, height }: Size,
  { at, hungAt }: Arrival,
  now: number,
): Stripe {
  const along = index / count;
  const since = now - at;
  const hung = hungAt === null ? 0 : hanging(along, now - hungAt);
  const dropped = out(part(since, along * DROP_SPREAD, DROP));
  return {
    x: along * width,
    y: 0,
    w: width / count,
    h: (hung + (1 - hung) * dropped) * height,
    hung: hung * height,
    dye: part(since, along * DROP_SPREAD, DYE),
    fold: inOut(part(since, FOLD_AT + along * FOLD_SPREAD, FOLD)),
  };
}

export function drawCloth(pen: CanvasRenderingContext2D, { width, height }: Size, now: number) {
  const [cloth, crease] = ["--color-sunken", "--color-border-2"].map(token);
  const w = width / THREADS;
  for (let i = 0; i < THREADS; i++) {
    const along = i / THREADS;
    const h = hanging(along, now) * height;
    pen.fillStyle = cloth ?? "";
    pen.fillRect(i * w, 0, w + SEAM, h);
    pen.globalAlpha = creaseAt(along, now);
    pen.fillStyle = crease ?? "";
    pen.fillRect(i * w, 0, w, h);
    pen.globalAlpha = 1;
  }
}

export function sizeCanvas(canvas: HTMLCanvasElement, pen: CanvasRenderingContext2D): Size {
  const sharpness = Math.min(2, window.devicePixelRatio);
  const size = { width: canvas.clientWidth, height: canvas.clientHeight };
  canvas.width = Math.round(size.width * sharpness);
  canvas.height = Math.round(size.height * sharpness);
  pen.setTransform(sharpness, 0, 0, sharpness, 0, 0);
  return size;
}

export function hangCurtain(canvas: HTMLCanvasElement, hungAt: number, calm: boolean): () => void {
  const pen = canvas.getContext("2d") as CanvasRenderingContext2D;
  let size = sizeCanvas(canvas, pen);
  let frame = 0;
  const draw = () => {
    pen.clearRect(0, 0, size.width, size.height);
    drawCloth(pen, size, calm ? HANG + HANG_SPREAD : performance.now() - hungAt);
    if (!calm) frame = requestAnimationFrame(draw);
  };
  const watch = new ResizeObserver(() => {
    size = sizeCanvas(canvas, pen);
    cancelAnimationFrame(frame);
    draw();
  });
  watch.observe(canvas);
  return () => {
    watch.disconnect();
    cancelAnimationFrame(frame);
  };
}
