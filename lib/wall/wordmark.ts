import { token } from "./token";

const LETTERS = [
  ["di", "--color-text"],
  ["t", "--color-yours"],
  ["t", "--color-theirs"],
  ["osaur", "--color-text"],
] as const;

export function writeWordmark(pen: CanvasRenderingContext2D, family: string, x: number): void {
  pen.font = `700 64px ${family}`;
  pen.letterSpacing = "-2px";
  let written = "";
  for (const [letters, colour] of LETTERS) {
    pen.fillStyle = token(colour);
    pen.fillText(letters, x + pen.measureText(written).width, 118);
    written += letters;
  }
}
