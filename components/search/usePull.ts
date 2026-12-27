import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from "react";
import { prefersCalm } from "@/lib/motion";

const STEPS: Record<string, number> = {
  ArrowRight: 20,
  ArrowUp: 20,
  ArrowLeft: -20,
  ArrowDown: -20,
};

type Pull = { x: number; y: number; vx: number; vy: number };
const REST: Pull = { x: 0, y: 0, vx: 0, vy: 0 };

function spring(pull: Pull, seconds: number): Pull {
  let { x, y, vx, vy } = pull;
  for (let half = 0; half < 2; half++) {
    vx += ((-x * 420 - vx * 27) * seconds) / 2;
    vy += ((-y * 420 - vy * 27) * seconds) / 2;
    x += (vx * seconds) / 2;
    y += (vy * seconds) / 2;
  }
  const still = Math.hypot(x, y) < 0.2 && Math.hypot(vx, vy) < 4;
  return still ? REST : { x, y, vx, vy };
}

function usePull(move: (pull: Pull) => void) {
  const pull = useRef(REST);
  const frame = useRef(0);
  const set = (next: Pull) => {
    pull.current = next;
    move(next);
  };
  const hold = (x: number, y: number) => {
    cancelAnimationFrame(frame.current);
    set({ ...REST, x, y });
  };
  const release = () => {
    cancelAnimationFrame(frame.current);
    if (prefersCalm()) {
      set(REST);
      return;
    }
    let last = performance.now();
    const step = (now: number) => {
      const seconds = Math.min(0.02, Math.max(0.001, (now - last) / 1000));
      last = now;
      set(spring(pull.current, seconds));
      if (pull.current !== REST) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  };
  const knock = (vx: number, vy: number) => {
    pull.current = { ...pull.current, vx, vy };
    release();
  };
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  return { pull, hold, release, knock };
}

export function usePullable(label: string, move: (pull: Pull) => void) {
  const { pull, hold, release, knock } = usePull(move);
  const grip = useRef<{ x: number; y: number } | null>(null);
  const [apart, setApart] = useState(0);
  const letGo = () => {
    grip.current = null;
    release();
  };
  const slider = {
    role: "slider",
    tabIndex: 0,
    "aria-label": label,
    "aria-valuemin": 0,
    "aria-valuemax": 200,
    "aria-valuenow": apart,
    "aria-valuetext": apart > 0 ? `${apart} pixels apart` : "Lined up",
    onPointerDown: (e: PointerEvent) => {
      const { x, y } = pull.current;
      grip.current = { x: e.clientX - x, y: e.clientY - y };
      hold(x, y);
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: PointerEvent) => {
      if (grip.current) hold(e.clientX - grip.current.x, e.clientY - grip.current.y);
    },
    onPointerUp: letGo,
    onPointerCancel: letGo,
    onKeyDown: (e: KeyboardEvent) => {
      const by = STEPS[e.key];
      if (!by) return;
      e.preventDefault();
      const next = Math.max(0, Math.min(200, apart + by));
      hold(next, 0);
      setApart(next);
    },
    onBlur: () => {
      if (apart === 0) return;
      setApart(0);
      release();
    },
  };
  return {
    slider,
    knock: (vx: number, vy: number) => {
      if (!grip.current) knock(vx, vy);
    },
  };
}
