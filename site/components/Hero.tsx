"use client";

import Link from "next/link";
import { type RefObject, useEffect, useRef, useState } from "react";
import { Star } from "@/components/icons";
import { PathText } from "@/components/tidy/parts";
import { cn } from "@/lib/cn";
import type { GivenPicture } from "@/lib/search/picture";
import { usePictureInput } from "@/lib/search/usePictureInput";
import { matchHeadline, problemText, usesText } from "@/lib/search/wording";
import { type Answer, askGhost, sampleAnswer } from "@/site/demo/answer";
import { demoDrawings } from "@/site/demo/match";
import type { Sample } from "@/site/demo/sample";
import { useShow } from "@/site/stage/show";
import { Command } from "./Command";
import { COMMAND, REPO } from "./links";
import { Section } from "./Section";

type State = { answer: Answer; turn: number; checking: boolean; problem: string | null };

const ABOUT_THE_FILE = ["blank", "too-big", "unreadable"];
const NOT_A_PICTURE =
  "That text isn’t an icon. Copy an image, or the code of an SVG, and paste again.";

function problemOf(error: unknown): string {
  const problem = error instanceof Error ? error.message : "";
  if (ABOUT_THE_FILE.includes(problem)) return problemText(problem, "the project");
  return "The project’s icons didn’t load. Check your connection and try again.";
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

function useStageAnswer({ yours, theirs, found }: Answer, turn: number, isAnswered: boolean) {
  useEffect(() => {
    useShow.setState(
      isAnswered
        ? { yours, theirs, found: found?.id ?? null, turn }
        : { yours: null, theirs: null, found: null, turn },
    );
  }, [yours, theirs, found, turn, isAnswered]);
}

type HeroProps = { samples: Sample[]; icons: number; project: string };

export function Hero(props: HeroProps) {
  const [first] = props.samples;
  if (!first) return null;
  return <Question first={first} {...props} />;
}

function Question({ first, samples, icons, project }: HeroProps & { first: Sample }) {
  const place = useRef<HTMLDivElement>(null);
  const { answer, turn, checking, problem, show, ask, refuse } = useAnswers(first, place);
  const { over, chooseFile } = usePictureInput(true, (picture) => {
    useShow.setState({ from: null });
    void ask(picture);
  });
  useTextPaste(refuse);
  const isAnswered = !checking && !problem;
  useStageAnswer(answer, turn, isAnswered);
  const pick = (sample: Sample) => {
    show(sample);
    if (matchMedia("(pointer: fine)").matches) void demoDrawings();
  };
  const choose = () => {
    chooseFile();
    void demoDrawings();
  };
  return (
    <Section
      scene="hero"
      id="ask"
      labelledBy="opening"
      className="max-wide:pt-4 wide:min-h-svh wide:pt-20"
    >
      <div ref={place}>
        <Intro />
        <Picks
          samples={samples}
          project={project}
          asked={isAnswered ? answer.name : null}
          onShow={pick}
          onChoose={choose}
        />
        <Verdict answer={answer} icons={icons} checking={checking} problem={problem} />
        <Next onChoose={choose} />
      </div>
      {over ? <DropHere /> : null}
    </Section>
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
      <h1 id="opening" className="-ml-[0.04em] text-opening font-bold text-balance">
        Get your icons under control.
      </h1>
      <p className="mt-2 max-w-[52ch] text-lead text-balance wide:mt-5">
        See every icon file in your codebase, find the duplicates, and check before you add another.
      </p>
    </>
  );
}

type PicksProps = {
  samples: Sample[];
  project: string;
  asked: string | null;
  onShow: (sample: Sample) => void;
  onChoose: () => void;
};

function Picks({ samples, project, asked, onShow, onChoose }: PicksProps) {
  return (
    <fieldset className="mt-3.5 wide:mt-6">
      <legend className="text-md font-semibold text-pretty wide:text-lg">
        Pick an icon to find in{" "}
        <a href={project} className="underline decoration-1 underline-offset-4 hover:decoration-2">
          a real project
        </a>
        <span className="max-phone:hidden">, or paste yours</span>.
      </legend>
      <div className="mt-2 grid grid-cols-6 gap-1.5 phone:flex phone:flex-wrap wide:mt-2.5">
        {samples.map((sample) => (
          <button
            key={sample.name}
            type="button"
            title={sample.name}
            aria-label={sample.name}
            aria-pressed={asked === sample.name}
            onClick={(e) => {
              useShow.setState({ from: middleOf(e.currentTarget) });
              onShow(sample);
            }}
            className={cn(
              "grid aspect-square cursor-pointer place-items-center bg-sunken press hover:bg-sunken-2 phone:size-12",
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
          className="cursor-pointer px-4 text-md font-semibold inset-ring-2 inset-ring-text press hover:bg-text hover:text-white focus-visible:-outline-offset-5 max-phone:hidden phone:h-12"
        >
          Choose a file
        </button>
      </div>
    </fieldset>
  );
}

function middleOf(button: HTMLElement) {
  const { left, top, width, height } = button.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
}

function missText({ match }: Answer, icons: number): string {
  if (match.of === "picture") {
    return "It looks like a photo or an illustration. Try an icon, or a screenshot of one.";
  }
  return `None of its ${icons} icon files comes close enough. The full demo also searches by name.`;
}

type VerdictProps = {
  answer: Answer;
  icons: number;
  checking: boolean;
  problem: string | null;
};

function Verdict({ answer, icons, checking, problem }: VerdictProps) {
  const { match, found } = answer;
  const { title, note } = matchHeadline(match, "the project", false);
  let text = found ? note : missText(answer, icons);
  if (checking) text = "The first one takes a moment.";
  if (problem) text = problem;
  return (
    <div role="status" className="mt-3 min-h-23 wide:mt-5 wide:min-h-26">
      <p className="text-2xl font-bold text-balance">
        {checking ? "Comparing it with the project’s icons…" : null}
        {!checking && problem ? "That didn’t work" : null}
        {checking || problem ? null : title}
      </p>
      <p className="mt-1 text-sm text-pretty wide:text-md">{text}</p>
      {found && !problem && !checking ? (
        <p className="mt-1 flex flex-wrap items-baseline gap-x-3.5 text-sm">
          <code className="font-mono wrap-anywhere">
            <PathText path={found.path.slice(found.path.lastIndexOf("/") + 1)} />
          </code>
          <span className="text-text-3">{usesText(found)}</span>
        </p>
      ) : null}
    </div>
  );
}

const LINK = "py-2 text-md font-semibold underline decoration-2 underline-offset-6";

function Next({ onChoose }: { onChoose: () => void }) {
  return (
    <div className="mt-2 wide:mt-4">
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
        <a
          href={REPO}
          className={cn(LINK, "inline-flex items-center gap-2 hover:decoration-yours")}
        >
          <Star size={18} strokeWidth={2.25} aria-hidden />
          Star it on GitHub
        </a>
      </div>
      <p className="mt-2 text-sm text-balance text-text-3 phone:mt-3">
        Open source and local-first.
        <span className="max-phone:hidden"> Needs Node 24 or newer.</span> Your icon stays in your
        browser.
      </p>
    </div>
  );
}
