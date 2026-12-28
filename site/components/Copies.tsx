"use client";

import { useEffect, useState } from "react";
import { Thumb } from "@/components/search/Thumb";
import { nameOf } from "@/lib/tidy/brief";
import { placeAt } from "@/lib/tidy/round";
import type { Choice, CopySet } from "@/lib/tidy/status";
import { aboutText, word } from "@/lib/tidy/wording";
import { useShow } from "@/site/stage/show";
import { CopyChoice, Separate } from "./CopyChoice";
import { Outcome } from "./Outcome";
import { Lead, Section, Title } from "./Section";

export function Copies({ count, unreferenced }: { count: number; unreferenced: number }) {
  return (
    <Section scene="pairs" labelledBy="copies">
      <Title id="copies">Find duplicates and choose which to keep.</Title>
      <Lead>
        This project has saved {word(count)} icons twice. Pick the file to keep, and Dittosaur lists
        the lines that use the other one, for you or your coding agent to change. It doesn’t edit
        your code.
      </Lead>
      <p className="mt-5 max-w-[52ch] text-md text-text-3 text-pretty">
        Dittosaur also found no reference to {word(unreferenced)} icon files. It doesn’t call them
        unused, because code can build a path from pieces.
      </p>
    </Section>
  );
}

const whyItAsks = ({ packages }: CopySet) =>
  packages > 1
    ? "A package that is published on its own can’t read a file from another one, so both may be needed."
    : "Someone may have wanted two names, so check before you merge them.";

export function Chooser({ sets }: { sets: CopySet[] }) {
  const at = useShow(({ pair }) => pair);
  const [choices, setChoices] = useState<Record<string, Choice>>({});
  const set = sets[at];
  const picked = set ? placeAt(set).picked : null;
  const choice = (set && choices[set.hash]) ?? (picked ? { keep: picked } : "open");
  const kept = typeof choice === "object" ? choice.keep : null;
  const stays = set?.copies.find(({ path }) => path === kept)?.id ?? null;
  useEffect(() => useShow.setState({ stays }), [stays]);
  if (!set) return null;
  const choose = (next: Choice) => setChoices((old) => ({ ...old, [set.hash]: next }));
  return (
    <Section scene="pair" id="choose" labelledBy="choose-title">
      <h2 id="choose-title" className="text-3xl font-bold">
        {set.maybeOnPurpose ? "Separate on purpose?" : "Which one stays?"}
      </h2>
      <p className="mt-2 max-w-[60ch] text-md text-pretty">
        {aboutText(set)} {set.maybeOnPurpose ? whyItAsks(set) : null}
      </p>
      <Sets sets={sets} at={at} />
      <div className="mt-4 border-2 border-text">
        <fieldset>
          <legend className="sr-only">Which file stays</legend>
          {set.copies.map((copy) => (
            <CopyChoice
              key={copy.id}
              copy={copy}
              pale={set.pale}
              choice={choice}
              onKeep={() => choose({ keep: copy.path })}
            />
          ))}
          <Separate chosen={choice === "separate"} onChoose={() => choose("separate")} />
        </fieldset>
        <Outcome key={set.hash} set={set} choice={choice} />
      </div>
    </Section>
  );
}

function Sets({ sets, at }: { sets: CopySet[]; at: number }) {
  return (
    <fieldset className="mt-4">
      <legend className="sr-only">Duplicates in this project</legend>
      <div className="grid max-w-103 grid-cols-7 gap-1.5 phone:gap-2">
        {sets.map(({ hash, pale, copies: [first] }, i) => (
          <button
            key={hash}
            type="button"
            aria-pressed={i === at}
            aria-label={nameOf(first?.path ?? "")}
            title={nameOf(first?.path ?? "")}
            onClick={() => useShow.setState({ pair: i })}
            className="grid aspect-square cursor-pointer place-items-center inset-ring inset-ring-border-2 press hover:inset-ring-text aria-pressed:inset-ring-3 aria-pressed:inset-ring-text"
          >
            <Thumb src={`/demo/files/${first?.id}.svg`} pale={pale} className="size-6" />
          </button>
        ))}
      </div>
    </fieldset>
  );
}
