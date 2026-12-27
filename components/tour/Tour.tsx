"use client";

import { type RefObject, useEffect, useMemo, useRef, useState } from "react";
import { useLingering } from "@/lib/hooks/useLingering";
import { prefersCalm } from "@/lib/motion";
import { STAR } from "@/lib/search/samples";
import type { Item } from "@/lib/search/stock";
import { OPEN_LAYERS } from "@/lib/search/useKeys";
import type { Scene } from "@/lib/search/useSearch";
import type { Context } from "@/lib/search/views";
import { useExplorerStore } from "@/lib/store";
import { isOnScreen, nextStep, noteFor, type Step, seenIn, stepsFor } from "@/lib/tour/steps";
import { WAVE_MS } from "@/lib/wall/entrance";
import type { Wall } from "@/lib/wall/wall";
import { anchorFor } from "./anchors";
import { Note, NoteAction } from "./Note";

const LEAVING_MS = 120;
const WAIT_MS = 300;
const WAIT_FOR_ANSWER_MS = 900;

export type TourProps = {
  sourceId: number;
  scene: Scene;
  context: Context;
  isPhone: boolean;
  isAnswerOpen: boolean;
  isTidying: boolean;
  isAway: boolean;
  wall: RefObject<Wall | null>;
  onStart: () => void;
  onTry: () => void;
  onHome: () => void;
  onShowCopies: () => void;
  onPoint: (item: Item | null) => void;
  onLetGo: () => void;
};

function useProgress({ scene, context, isTidying, onStart }: TourProps) {
  const { isOver, known } = useExplorerStore((s) => s.tour);
  const learnStep = useExplorerStore((s) => s.learnStep);
  const endTour = useExplorerStore((s) => s.endTour);
  const copies = context.stocks.icon.repeated.length;
  const steps = useMemo(() => stepsFor(copies), [copies]);
  const next = nextStep(steps, known);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a tour starts on the wall, then follows the visitor
  useEffect(() => {
    if (!isOver) onStart();
  }, [isOver]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: only something new on screen teaches a step
  useEffect(() => {
    const step = isTidying ? "copies" : seenIn(scene, known);
    if (step && !isOver) learnStep(step);
  }, [scene, isTidying]);
  useEffect(() => {
    if (next === null && !isOver) endTour();
  }, [next, isOver, endTour]);

  return { steps, copies, next: isOver ? null : next };
}

function useDue(step: Step | null, sourceId: number): Step | null {
  const [isFirstLook] = useState(() => !useExplorerStore.getState().greeted.includes(sourceId));
  const hasShown = useRef(false);
  const [due, setDue] = useState<Step | null>(null);
  useEffect(() => {
    if (step === null) return;
    const sweep = isFirstLook && !hasShown.current && !prefersCalm() ? WAVE_MS : 0;
    const wait = step === "answer" ? WAIT_FOR_ANSWER_MS : WAIT_MS + sweep;
    const timer = setTimeout(() => {
      hasShown.current = true;
      setDue(step);
    }, wait);
    return () => {
      clearTimeout(timer);
      setDue(null);
    };
  }, [step, isFirstLook]);
  return due === step ? due : null;
}

function useWatch(step: Step | null, onEscape: () => void, onPull: () => void) {
  // biome-ignore lint/correctness/useExhaustiveDependencies: both only set state, so an older copy does the same
  useEffect(() => {
    if (step === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.querySelector(OPEN_LAYERS)) return;
      e.preventDefault();
      onEscape();
    };
    const onDown = (e: PointerEvent) => {
      if ((e.target as Element).closest("[data-overlay]")) onPull();
    };
    window.addEventListener("keydown", onKey, true);
    if (step === "answer") window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [step]);
}

function useNote(props: TourProps) {
  const { sourceId, scene, context, isPhone, isAway, wall, onPoint } = props;
  const { steps, next, copies } = useProgress(props);
  const isReady = next !== null && !isAway && isOnScreen(next, scene, props);
  const step = useDue(isReady ? next : null, sourceId);
  const { icon } = context.stocks;
  const hasMatch = scene.chosen !== null;
  const anchor = useMemo(
    () => step && anchorFor(step, { wall, items: icon.items, isPhone, hasMatch, onPoint }),
    [step, wall, icon, isPhone, hasMatch, onPoint],
  );
  useEffect(() => {
    if (step === "icon") return () => onPoint(null);
  }, [step, onPoint]);
  return useMemo(() => {
    if (!step || !anchor) return null;
    const text = noteFor(step, { scene, context, copies, isPhone });
    return { step, anchor, text, count: `${steps.indexOf(step) + 1} of ${steps.length}` };
  }, [step, anchor, scene, context, copies, isPhone, steps]);
}

export function Tour(props: TourProps) {
  const learnStep = useExplorerStore((s) => s.learnStep);
  const endTour = useExplorerStore((s) => s.endTour);
  const note = useNote(props);
  const { shown, leaving } = useLingering(note, LEAVING_MS);
  const then = (act: () => void) => () => {
    if (document.activeElement?.closest("[data-tour]")) props.onLetGo();
    act();
  };
  useWatch(note?.step ?? null, then(endTour), () => learnStep("answer"));
  return (
    <>
      <p role="status" className="sr-only">
        {note ? `Tour, ${note.count}. ${note.text.title}. ${note.text.body}` : ""}
      </p>
      {shown ? (
        <Note key={shown.step} {...shown} isLeaving={leaving}>
          <Actions {...props} step={shown.step} then={then} />
        </Note>
      ) : null}
    </>
  );
}

type ActionsProps = Pick<TourProps, "onTry" | "onHome" | "onShowCopies"> & {
  step: Step;
  then: (act: () => void) => () => void;
};

function Actions({ step, then, onTry, onHome, onShowCopies }: ActionsProps) {
  const learnStep = useExplorerStore((s) => s.learnStep);
  const endTour = useExplorerStore((s) => s.endTour);
  const advance = () => {
    if (step === "answer") onHome();
    learnStep(step);
  };
  const showCopies = () => {
    endTour();
    onShowCopies();
  };
  return (
    <>
      {step === "paste" ? (
        <NoteAction main label="Try it with a star" picture={STAR.svg} onClick={then(onTry)} />
      ) : null}
      {step === "answer" || step === "icon" ? (
        <NoteAction main={step === "answer"} label="Next" onClick={then(advance)} />
      ) : null}
      {step === "copies" ? <NoteAction main label="Show them" onClick={then(showCopies)} /> : null}
      <NoteAction label={step === "copies" ? "Done" : "Skip"} onClick={then(endTour)} />
    </>
  );
}
