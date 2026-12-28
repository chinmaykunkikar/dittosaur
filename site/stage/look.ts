import { token } from "@/lib/wall/token";
import type { Look } from "./shapes";

export function lookOf(place: HTMLElement): Look {
  return {
    ink: token("--color-text"),
    paper: token("--color-surface"),
    yours: token("--color-yours"),
    theirs: token("--color-theirs"),
    lights: ["--light-close", "--light-minimise", "--light-zoom"].map(token),
    font: getComputedStyle(place).fontFamily,
  };
}

export function channelsOf(hex: string): number[] {
  const digits = hex.slice(1);
  const whole = digits.length === 3 ? [...digits].map((digit) => digit + digit).join("") : digits;
  return [0, 2, 4].map((at) => Number.parseInt(whole.slice(at, at + 2), 16));
}
