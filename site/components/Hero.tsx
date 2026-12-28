"use client";

import Link from "next/link";
import { type RefObject, useEffect, useRef, useState } from "react";
import { PathText } from "@/components/tidy/parts";
import { cn } from "@/lib/cn";
import type { GivenPicture } from "@/lib/search/picture";
import { usePictureInput } from "@/lib/search/usePictureInput";
import { matchHeadline, problemText, usesText } from "@/lib/search/wording";
import { type Answer, askGhost, sampleAnswer } from "@/site/demo/answer";
import { demoDrawings } from "@/site/demo/match";
import type { Sample } from "@/site/demo/sample";
import { Command } from "./Command";
import { COMMAND } from "./links";
import { Wall } from "./Wall";

type State = { answer: Answer; turn: number; checking: boolean; problem: string | null };

const ABOUT_THE_FILE = ["blank", "too-big", "unreadable"];
const NOT_A_PICTURE =
  "That text isn’t an icon. Copy an image, or the code of an SVG, and paste again.";

function problemOf(error: unknown): string {
  const problem = error instanceof Error ? error.message : "";
  if (ABOUT_THE_FILE.includes(problem)) return problemText(problem, "the project");
  return "The icons didn’t load, so there was nothing to compare with. Try again.";
}

function useAnswers(first: Sample, place: RefObject<HTMLElement | null>) {
  const [state, setState] = useState<State>(() => ({
    answer: sampleAnswer(first),
    turn: 0,
    checking: false,
    problem: null,
  }));
  const turn = useRef(0);
  const show = (sample: Sample) => {
    turn.current += 1;
    setState({
      answer: sampleAnswer(sample),
      turn: turn.current,
      checking: false,
      problem: null,
    });
  };
  const bringIntoView = () => place.current?.scrollIntoView({ block: "nearest" });
  const refuse = (problem: string) => {
    turn.current += 1;
    bringIntoView();
    setState((old) => ({ ...old, checking: false, problem }));
  };
  const ask = async (picture: GivenPicture) => {
    const mine = ++turn.current;
    bringIntoView();
    setState((old) => ({ ...old, checking: true, problem: null }));
    try {
      const answer = await askGhost(picture);
      if (mine !== turn.current) return;
      setState({ answer, turn: mine, checking: false, problem: null });
    } catch (error) {
      if (mine === turn.current) refuse(problemOf(error));
    }
  };
  return { ...state, show, ask, refuse };
}

function useTextPaste(refuse: (problem: string) => void) {
  const latest = useRef(refuse);
  latest.current = refuse;
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (e.defaultPrevented || e.target instanceof HTMLInputElement) return;
      if (e.clipboardData?.getData("text")) latest.current(NOT_A_PICTURE);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);
}

function useEarlyMatches(samples: Sample[]) {
  useEffect(() => {
    for (const { theirs } of samples.map(sampleAnswer)) {
      if (theirs) new Image().src = theirs.href;
    }
  }, [samples]);
}

type HeroProps = { samples: Sample[]; icons: number; wall: number[] };

export function Hero({ samples, icons, wall }: HeroProps) {
  const [first] = samples;
  if (!first) return null;
  return <Question first={first} samples={samples} icons={icons} wall={wall} />;
}

function Question({ first, samples, icons, wall }: HeroProps & { first: Sample }) {
  const place = useRef<HTMLElement>(null);
  const band = useRef<HTMLDivElement>(null);
  const { answer, turn, checking, problem, show, ask, refuse } = useAnswers(first, place);
  const { over, chooseFile } = usePictureInput(true, (picture) => void ask(picture));
  useTextPaste(refuse);
  useEarlyMatches(samples);
  const pick = (sample: Sample) => {
    show(sample);
    band.current?.scrollIntoView({ block: "nearest" });
    if (matchMedia("(pointer: fine)").matches) void demoDrawings();
  };
  const choose = () => {
    chooseFile();
    void demoDrawings();
  };
  return (
    <section ref={place} id="ask" className="overflow-x-clip">
      <div className="mx-auto grid max-w-page gap-x-16 pt-2 wide:gutter wide:grid-cols-[minmax(0,1.02fr)_minmax(0,1fr)] wide:grid-rows-[auto_auto_1fr] wide:pt-5">
        <div className="max-wide:gutter">
          <Intro />
          <Picks
            samples={samples}
            icons={icons}
            asked={answer.name}
            onShow={pick}
            onChoose={choose}
          />
        </div>
        <Wall
          ids={wall}
          answer={answer}
          turn={turn}
          className="mt-3.5 max-wide:gutter wide:col-start-2 wide:row-span-3 wide:row-start-1 wide:mt-1"
        />
        <Verdict ref={band} answer={answer} icons={icons} checking={checking} problem={problem} />
        <Next onChoose={choose} />
      </div>
      {over ? <DropHere /> : null}
    </section>
  );
}

function DropHere() {
  return (
    <p
      aria-hidden
      className="pointer-events-none fixed inset-0 z-30 flex animate-appear items-center justify-center bg-sunken-2/90 text-display font-bold"
    >
      Drop it
    </p>
  );
}

function Intro() {
  return (
    <>
      <h1 className="-ml-[0.04em] text-opening font-bold">
        <span className="block">Stop adding icons </span>
        <span className="block">you already have.</span>
      </h1>
      <p className="mt-3 max-w-[38ch] text-lead text-pretty wide:mt-6">
        Dittosaur finds an icon in your project by its shape, whatever the file is called.
      </p>
    </>
  );
}

type PicksProps = {
  samples: Sample[];
  icons: number;
  asked: string;
  onShow: (sample: Sample) => void;
  onChoose: () => void;
};

function Picks({ samples, icons, asked, onShow, onChoose }: PicksProps) {
  return (
    <fieldset className="mt-4.5 wide:mt-7">
      <legend className="text-lg font-semibold text-pretty">
        Pick one<span className="max-phone:hidden">, or paste your own,</span> to find it in a real
        app’s {icons} icons.
      </legend>
      <div className="mt-2.5 grid grid-cols-6 gap-1.5 phone:flex phone:flex-wrap phone:gap-2">
        {samples.map((sample) => (
          <button
            key={sample.name}
            type="button"
            title={sample.name}
            aria-label={sample.name}
            aria-pressed={asked === sample.name}
            onClick={() => onShow(sample)}
            className={cn(
              "grid aspect-square cursor-pointer place-items-center bg-sunken press hover:bg-sunken-2 phone:size-14",
              asked === sample.name && "bg-yours hover:bg-yours",
            )}
          >
            {/* biome-ignore lint/performance/noImgElement: an inline svg string, not a page image */}
            <img
              src={`data:image/svg+xml,${encodeURIComponent(sample.svg.replaceAll("currentColor", "#1e2023"))}`}
              alt=""
              className="size-6"
            />
          </button>
        ))}
        <button
          type="button"
          onClick={onChoose}
          className="cursor-pointer px-5 text-md font-semibold inset-ring-2 inset-ring-text press hover:bg-text hover:text-white focus-visible:-outline-offset-5 max-phone:hidden phone:h-14"
        >
          Choose a file
        </button>
      </div>
    </fieldset>
  );
}

function missText({ match }: Answer, icons: number): string {
  if (match.of === "picture") {
    return "It reads as a photo or an illustration, so it was compared with the project’s pictures. Try an icon, or a screenshot of one.";
  }
  return `None of its ${icons} icon files comes close enough. The full demo can also search by name.`;
}

type VerdictProps = {
  ref: RefObject<HTMLDivElement | null>;
  answer: Answer;
  icons: number;
  checking: boolean;
  problem: string | null;
};

function Verdict({ ref, answer, icons, checking, problem }: VerdictProps) {
  const { match, found } = answer;
  const { title, note } = matchHeadline(match, "the project", false);
  let text = found ? note : missText(answer, icons);
  if (checking) text = "The first one takes a moment.";
  if (problem) text = problem;
  return (
    <div
      ref={ref}
      role="status"
      className="mt-3.5 min-h-32 content-center bg-text py-4 text-white max-wide:gutter wide:min-h-36 wide:px-6"
    >
      <p className="text-2xl font-bold text-balance wide:text-3xl">
        {checking ? "Comparing it with the project’s icons…" : null}
        {!checking && problem ? "That didn’t work" : null}
        {checking || problem ? null : title}
      </p>
      <p className="mt-1 text-sm text-pretty text-white/80 wide:text-md">{text}</p>
      {found && !problem && !checking ? (
        <p className="mt-2 flex flex-wrap items-baseline gap-x-3.5 text-sm wide:text-md">
          <code className="font-mono wrap-anywhere">
            <PathText path={found.path.slice(found.path.lastIndexOf("/") + 1)} />
          </code>
          <span className="text-white/80">{usesText(found)}</span>
        </p>
      ) : null}
    </div>
  );
}

const LINK = "py-2 text-md font-semibold underline decoration-2 underline-offset-6";

function Next({ onChoose }: { onChoose: () => void }) {
  return (
    <div className="mt-3 max-wide:gutter wide:mt-6">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Command command={COMMAND} className="max-phone:hidden" />
        <Link href="/try/" className={cn(LINK, "hover:decoration-yours")}>
          Open the full demo
        </Link>
        <button
          type="button"
          onClick={onChoose}
          className={cn(LINK, "cursor-pointer phone:hidden")}
        >
          Use your own icon
        </button>
      </div>
      <p className="mt-2 text-sm text-text-3 phone:mt-4">
        Open source, and runs on your computer.
        <span className="max-phone:hidden"> Needs Node 24 or newer.</span>
      </p>
    </div>
  );
}
