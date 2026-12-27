"use client";

import Link from "next/link";
import { type RefObject, useEffect, useRef, useState } from "react";
import { PathText } from "@/components/tidy/parts";
import { cn } from "@/lib/cn";
import type { GivenPicture } from "@/lib/search/picture";
import { usePictureInput } from "@/lib/search/usePictureInput";
import { matchHeadline, problemText, usesText } from "@/lib/search/wording";
import { type Answer, askGhost, sampleAnswer } from "@/site/demo/answer";
import type { Sample } from "@/site/demo/sample";
import { Command } from "./Command";
import { COMMAND } from "./links";
import { Poster } from "./Poster";

type State = { answer: Answer; checking: boolean; problem: string | null };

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
    checking: false,
    problem: null,
  }));
  const turn = useRef(0);
  const show = (sample: Sample) => {
    turn.current += 1;
    setState({ answer: sampleAnswer(sample), checking: false, problem: null });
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
      if (mine === turn.current) setState({ answer, checking: false, problem: null });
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

export function Hero({ samples, icons }: { samples: Sample[]; icons: number }) {
  const [first] = samples;
  if (!first) return null;
  return <Question first={first} samples={samples} icons={icons} />;
}

function Question({ first, samples, icons }: { first: Sample; samples: Sample[]; icons: number }) {
  const place = useRef<HTMLElement>(null);
  const { answer, checking, problem, show, ask, refuse } = useAnswers(first, place);
  const { over, chooseFile } = usePictureInput(true, (picture) => void ask(picture));
  useTextPaste(refuse);
  return (
    <section ref={place} id="ask" className="overflow-x-clip">
      <div className="gutter mx-auto grid max-w-page items-center gap-x-12 gap-y-10 pt-6 pb-12 wide:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] wide:pt-4 wide:pb-14">
        <Intro />
        <div className="mx-auto w-full max-w-[min(36rem,57svh)] wide:mr-0">
          <p className="mb-5 text-lg font-semibold text-balance">
            Try it on {icons} icons from a real open source app.
          </p>
          <Poster
            key={answer.yours.href}
            yours={answer.yours}
            theirs={answer.theirs}
            className="aspect-square w-full"
          />
          <Legend both={answer.theirs !== null} />
        </div>
      </div>
      <Verdict answer={answer} icons={icons} checking={checking} problem={problem}>
        <Asks samples={samples} asked={answer.name} onShow={show} onChoose={chooseFile} />
      </Verdict>
      {over ? (
        <p
          aria-hidden
          className="pointer-events-none fixed inset-0 z-30 flex animate-appear items-center justify-center bg-sunken-2/90 text-display font-bold"
        >
          Drop it
        </p>
      ) : null}
    </section>
  );
}

function Intro() {
  return (
    <div>
      <h1 className="-ml-[0.04em] text-display font-bold text-balance">
        <span className="block">Paste an icon. </span>
        <span className="block">See if you already have it.</span>
      </h1>
      <p className="mt-8 max-w-[34ch] text-lead text-pretty">
        Dittosaur compares it with the image files in your project, shows you the closest one and
        gives you its path.
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
        <Command command={COMMAND} />
        <Link
          href="/try/"
          className="py-2 text-md font-semibold underline decoration-2 underline-offset-6 hover:decoration-yours"
        >
          Open the full demo
        </Link>
      </div>
      <p className="mt-5 text-sm text-text-3">
        Open source, and runs on your computer. Needs Node 24 or newer.
      </p>
    </div>
  );
}

function Legend({ both }: { both: boolean }) {
  return (
    <p className="mt-5 flex flex-wrap gap-x-5 gap-y-1 text-sm">
      <span className="flex items-center gap-2">
        <span aria-hidden className="size-3 bg-yours" />
        Yours
      </span>
      {both ? (
        <>
          <span className="flex items-center gap-2">
            <span aria-hidden className="size-3 bg-theirs" />
            The project’s
          </span>
          <span className="ml-auto text-text-3">Drag to pull them apart</span>
        </>
      ) : null}
    </p>
  );
}

type VerdictProps = {
  answer: Answer;
  icons: number;
  checking: boolean;
  problem: string | null;
  children: React.ReactNode;
};

function Verdict({ answer, icons, checking, problem, children }: VerdictProps) {
  const { match, found } = answer;
  const { title, note } = matchHeadline(match, "the project", false);
  let text = found ? note : `Dittosaur checked it against ${icons} icon files. ${note}`;
  if (checking) text = "The first one takes a moment.";
  if (problem) text = problem;
  return (
    <div className="bg-text text-white">
      <div className="gutter mx-auto grid max-w-page gap-x-12 gap-y-8 py-7 wide:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] wide:items-center">
        <div role="status" className="min-h-30 content-center wide:order-last">
          <p className="text-3xl font-bold text-balance">
            {checking ? "Comparing it with the project’s icons…" : null}
            {!checking && problem ? "That didn’t work" : null}
            {checking || problem ? null : title}
          </p>
          <p className="mt-1.5 text-md text-white/80">{text}</p>
          {found && !problem && !checking ? (
            <p className="mt-3 text-md">
              <code className="font-mono text-sm wrap-anywhere">
                <PathText path={found.path} />
              </code>
              <span className="mt-0.5 block text-sm text-white/70">{usesText(found)}</span>
            </p>
          ) : null}
        </div>
        {children}
      </div>
    </div>
  );
}

type AsksProps = {
  samples: Sample[];
  asked: string;
  onShow: (sample: Sample) => void;
  onChoose: () => void;
};

function Asks({ samples, asked, onShow, onChoose }: AsksProps) {
  return (
    <fieldset>
      <legend className="text-md">Try another icon, or paste your own.</legend>
      <div className="mt-4 flex flex-wrap gap-2">
        {samples.map((sample) => (
          <button
            key={sample.name}
            type="button"
            title={sample.name}
            aria-label={sample.name}
            aria-pressed={asked === sample.name}
            onClick={() => onShow(sample)}
            className={cn(
              "grid size-13 cursor-pointer place-items-center bg-white/90 press hover:bg-white",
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
          className="h-13 cursor-pointer px-5 text-md font-semibold inset-ring inset-ring-white/50 press hover:bg-white hover:text-text"
        >
          Choose a file
        </button>
      </div>
    </fieldset>
  );
}
