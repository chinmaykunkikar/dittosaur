export const EASE_OUT_QUART = "cubic-bezier(0.25, 1, 0.5, 1)";
export const EASE_OUT_EXPO = "cubic-bezier(0.16, 1, 0.3, 1)";

export const EASE_IN_OUT = "cubic-bezier(0.77, 0, 0.175, 1)";

export const prefersCalm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const inOut = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);
export const out = (t: number) => 1 - (1 - t) ** 4;
export const part = (now: number, from: number, ms: number) =>
  Math.min(1, Math.max(0, (now - from) / ms));
