import { STAR } from "@/lib/search/samples";
import type { Scene } from "@/lib/search/useSearch";
import { type Context, layOut } from "@/lib/search/views";

export type Step = "paste" | "answer" | "icon" | "copies";
export type NoteText = { title: string; body: string };

export function stepsFor(copies: number): Step[] {
  const always: Step[] = ["paste", "answer", "icon"];
  return copies > 0 ? [...always, "copies"] : always;
}

export function nextStep(steps: Step[], known: Step[]): Step | null {
  return steps.find((step) => !known.includes(step)) ?? null;
}

export function seenIn({ view }: Scene, known: Step[]): Step | null {
  if (view.type === "check") return "paste";
  if (view.type === "all" && known.includes("paste")) return "answer";
  if (view.type === "pick" && view.onWall) return "icon";
  return view.type === "filter" && view.key === "copies" ? "copies" : null;
}

type Shown = { isPhone: boolean; isAnswerOpen: boolean };

export function isOnScreen(step: Step, scene: Scene, { isPhone, isAnswerOpen }: Shown): boolean {
  const { kind, view, laid, chosen, inks } = scene;
  if (step !== "answer") return view.type === "all" && kind === "icon";
  if (view.type !== "check" || !inks || !isAnswerOpen) return false;
  return chosen !== null || (!isPhone && Boolean(laid.groups?.length));
}

function lessonIn({ view, chosen, laid }: Scene, context: Context): string {
  if (view.type !== "check" || !chosen || chosen !== laid.first) return "";
  const { picture, match } = view.check;
  const isFound = match.kind === "same" || match.kind === "near";
  if (picture.name !== STAR.name || !isFound) return "";
  const { groups, keep } = layOut({ type: "search", text: STAR.name }, "icon", context);
  if (keep?.has(chosen) || groups?.some(({ items }) => items.includes(chosen))) return "";
  return ` In ${context.project} it’s called ${chosen.name}, so a search for “star” would miss it.`;
}

function answerText(scene: Scene, context: Context): NoteText {
  if (!scene.chosen) {
    return {
      title: "No match this time",
      body: "These are the nearest shapes. Pick one to lay it over your icon.",
    };
  }
  return {
    title: `Orange is yours, blue is ${context.project}’s`,
    body: `Where they match, it turns dark. Drag to pull them apart.${lessonIn(scene, context)}`,
  };
}

type Telling = { scene: Scene; context: Context; copies: number; isPhone: boolean };

export function noteFor(step: Step, { scene, context, copies, isPhone }: Telling): NoteText {
  if (step === "paste") {
    return {
      title: "Adding an icon? Ask here first",
      body: `Paste it, and Dittosaur tells you if ${context.project} already has one like it.`,
    };
  }
  if (step === "answer") return answerText(scene, context);
  if (step === "icon") {
    return {
      title: isPhone ? "Tap any icon" : "Click any icon",
      body: "You’ll see its path, what looks like it, and where the code uses it.",
    };
  }
  return {
    title: `${copies.toLocaleString("en")} duplicates`,
    body: "The same image, saved more than once. Go through them and choose which ones stay.",
  };
}
