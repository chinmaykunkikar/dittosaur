import type { Actor } from "./actor";
import { type Area, middleOf, type Point, shortSide } from "./places";
import { GUEST, type Prints } from "./prints";
import type { Caption } from "./scenes";
import { drawEyes, drawLogo, type Look } from "./shapes";

const REACH = 96;
const NEAREST = 26;
const FASTEST = 3600;
const SETTLED = 110;

export type Easel = {
  pen: CanvasRenderingContext2D;
  prints: Prints;
  look: Look;
  mono: string;
  area: Area;
  isCompact: boolean;
  pointer: Point | null;
  sway: number;
  solid: number;
};

type Pose = Point & { side: number };

export function poseOf(actor: Actor, { pointer, sway }: Easel): Pose {
  const isFront = actor.target?.isFront === true;
  const x = actor.x.at;
  const y = actor.y.at + sway * (isFront ? 0.25 : actor.depth);
  const speed = Math.hypot(actor.x.speed, actor.y.speed);
  const side = Math.max(0, actor.side.at) * (1 + Math.min(0.45, speed / FASTEST));
  if (!pointer || isFront) return { x, y, side };
  const [across, down] = [x - pointer.x, y - pointer.y];
  const away = Math.hypot(across, down);
  if (away >= REACH || away === 0) return { x, y, side };
  const pull = (1 - away / REACH) ** 2;
  return {
    x: x + (across / away) * pull * 16,
    y: y + (down / away) * pull * 16,
    side: side * (1 + pull * 0.75),
  };
}

export function paintActor(easel: Easel, actor: Actor, who: number, href = ""): void {
  const { pen, prints, solid } = easel;
  const alpha = Math.min(1, actor.alpha.at);
  if (!actor.target || alpha < 0.01) return;
  const pose = poseOf(actor, easel);
  if (pose.side < 1) return;
  const tiled = Math.min(1, actor.tiled.at) * (1 - solid);
  if (tiled > 0.02) {
    const side = actor.tile.side * (pose.side / Math.max(1, actor.side.at));
    pen.globalAlpha = alpha * tiled;
    pen.fillStyle = actor.tile.colour;
    pen.fillRect(pose.x - side / 2, pose.y - side / 2, side, side);
  }
  pen.globalCompositeOperation = actor.target.isBlended ? "multiply" : "source-over";
  if (actor.mix < 1) {
    pen.globalAlpha = alpha * (1 - actor.mix);
    prints.stamp(pen, who, actor.before, pose, href);
  }
  pen.globalAlpha = alpha * actor.mix;
  prints.stamp(pen, who, actor.colour, pose, href);
  pen.globalCompositeOperation = "source-over";
}

function swayed({ area, sway }: Easel): Point {
  const { x, y } = middleOf(area);
  return { x, y: y + sway * 0.6 };
}

export function paintLogo(easel: Easel): void {
  const { pen, solid, look, area } = easel;
  if (solid < 0.01) return;
  pen.globalAlpha = solid;
  drawLogo(pen, look, swayed(easel), shortSide(area));
}

export function paintEyes(easel: Easel): void {
  const { pen, solid, look, area } = easel;
  if (solid < 0.01) return;
  pen.globalAlpha = solid;
  pen.fillStyle = look.paper;
  drawEyes(pen, swayed(easel), shortSide(area));
}

function shortened(pen: CanvasRenderingContext2D, text: string, room: number): string {
  if (pen.measureText(text).width <= room) return text;
  const kept = [...text].findLastIndex(
    (_, end) => pen.measureText(`${text.slice(0, end)}…`).width <= room,
  );
  return `${text.slice(0, Math.max(1, kept))}…`;
}

function paintKeys({ pen, look, isCompact }: Easel, { x, y, keys = [] }: Caption): void {
  const size = isCompact ? 13 : 16;
  const [dot, gap, between] = [size * 0.75, size * 0.5, size * 1.4];
  pen.font = `600 ${size}px ${look.font}`;
  pen.textAlign = "left";
  const widths = keys.map(({ text }) => dot + gap + pen.measureText(text).width);
  const whole = widths.reduce((sum, width) => sum + width, between * (keys.length - 1));
  keys.forEach(({ ink, text }, n) => {
    const before = widths.slice(0, n).reduce((sum, width) => sum + width + between, 0);
    const left = x - whole / 2 + before;
    pen.fillStyle = look[ink];
    pen.fillRect(left, y + size * 0.14, dot, dot);
    pen.fillStyle = look.ink;
    pen.fillText(text, left + dot + gap, y);
  });
}

export function paintCaption(easel: Easel, actor: Actor): void {
  const caption = actor.target?.caption;
  const shown = 1 - actor.offBy() / SETTLED;
  if (!caption || shown <= 0) return;
  const { pen, look, mono, isCompact, sway } = easel;
  const y = caption.y + sway * 0.25;
  pen.globalAlpha = shown;
  pen.textBaseline = "top";
  if (caption.keys) {
    paintKeys(easel, { ...caption, y });
    return;
  }
  pen.textAlign = "center";
  pen.fillStyle = caption.isLight ? look.paper : look.ink;
  pen.font = `${isCompact ? 11 : 14}px ${mono}`;
  pen.fillText(shortened(pen, caption.name ?? "", caption.room), caption.x, y);
  if (!caption.note) return;
  pen.font = `600 ${isCompact ? 12 : 15}px ${look.font}`;
  pen.fillText(shortened(pen, caption.note, caption.room), caption.x, y + (isCompact ? 15 : 22));
}

export function nearestTo(easel: Easel, actors: Actor[]): number {
  const { pointer } = easel;
  if (!pointer) return GUEST;
  const away = actors.map((actor) => {
    if (actor.target?.isFront || actor.alpha.at < 0.3) return Number.POSITIVE_INFINITY;
    return Math.hypot(actor.x.at - pointer.x, actor.y.at - pointer.y);
  });
  const least = Math.min(...away);
  return least < NEAREST ? away.indexOf(least) : GUEST;
}

export function paintTag(easel: Easel, actor: Actor, name: string, isOnInk: boolean): void {
  const { pen, look, mono, area } = easel;
  const { x, y, side } = poseOf(actor, easel);
  pen.globalAlpha = 1;
  pen.font = `13px ${mono}`;
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  const width = pen.measureText(name).width + 18;
  const middle = Math.max(width / 2 + 6, Math.min(area.width - width / 2 - 6, x));
  const line = y > 56 ? y - side / 2 - 22 : y + side / 2 + 22;
  pen.fillStyle = isOnInk ? look.paper : look.ink;
  pen.fillRect(middle - width / 2, line - 13, width, 26);
  pen.fillStyle = isOnInk ? look.ink : look.paper;
  pen.fillText(name, middle, line + 1);
}
