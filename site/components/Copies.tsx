"use client";

import { useState } from "react";
import { Thumb } from "@/components/search/Thumb";
import type { UsageRow } from "@/lib/db/queries/stock";
import { nameOf } from "@/lib/tidy/brief";
import { placeAt } from "@/lib/tidy/round";
import type { Choice, CopySet } from "@/lib/tidy/status";
import { aboutText, word } from "@/lib/tidy/wording";
import { CopyChoice, Separate } from "./CopyChoice";
import { Outcome } from "./Outcome";

type Props = { sets: CopySet[]; usages: Record<string, UsageRow[]>; unreferenced: number };

export function Copies({ sets, usages, unreferenced }: Props) {
  const [at, setAt] = useState(0);
  const [choices, setChoices] = useState<Record<string, Choice>>({});
  const set = sets[at];
  if (!set) return null;
  const { picked } = placeAt(set);
  const choice = choices[set.hash] ?? (picked ? { keep: picked } : "open");
  return (
    <section aria-labelledby="copies" className="gutter mx-auto max-w-page py-20 wide:py-32">
      <div className="grid gap-x-12 gap-y-12 wide:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
        <div>
          <h2 id="copies" className="text-title font-bold text-balance">
            Find duplicates and choose which to keep.
          </h2>
          <p className="mt-6 max-w-[44ch] text-lead text-pretty">
            This project has saved {word(sets.length)} icons twice. Pick the file to keep, and
            Dittosaur lists the lines that use the other one, for you or your coding agent to
            change. It doesn’t edit your code.
          </p>
          <fieldset className="mt-9">
            <legend className="text-md font-semibold">Duplicates in this project</legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {sets.map(({ hash, pale, copies: [first] }, i) => (
                <button
                  key={hash}
                  type="button"
                  aria-pressed={i === at}
                  aria-label={nameOf(first?.path ?? "")}
                  title={nameOf(first?.path ?? "")}
                  onClick={() => setAt(i)}
                  className="grid size-15 cursor-pointer place-items-center inset-ring inset-ring-border-2 press hover:inset-ring-text aria-pressed:inset-ring-3 aria-pressed:inset-ring-text"
                >
                  <Thumb src={`/demo/files/${first?.id}.svg`} pale={pale} className="size-7" />
                </button>
              ))}
            </div>
          </fieldset>
          <p className="mt-10 max-w-[48ch] text-md text-text-3 text-pretty">
            Dittosaur also found no reference to {word(unreferenced)} icon files. It doesn’t call
            them unused, because code can build a path from pieces.
          </p>
        </div>
        <Pair
          key={set.hash}
          set={set}
          choice={choice}
          usages={usages}
          onChoose={(next) => setChoices((old) => ({ ...old, [set.hash]: next }))}
        />
      </div>
    </section>
  );
}

type PairProps = {
  set: CopySet;
  choice: Choice;
  usages: Record<string, UsageRow[]>;
  onChoose: (choice: Choice) => void;
};

const whyItAsks = ({ packages }: CopySet) =>
  packages > 1
    ? "A package that is published on its own can’t read a file from another one, so both may be needed."
    : "Someone may have wanted two names, so check before you merge them.";

function Pair({ set, choice, usages, onChoose }: PairProps) {
  return (
    <div className="self-start border-2 border-text">
      <fieldset>
        <legend className="float-left w-full px-5 pt-5 text-3xl font-bold phone:px-6 phone:pt-6">
          {set.maybeOnPurpose ? "Separate on purpose?" : "Which one stays?"}
        </legend>
        <p className="clear-both max-w-[60ch] px-5 pt-2 pb-5 text-md text-pretty phone:px-6 phone:pb-6">
          {aboutText(set)} {set.maybeOnPurpose ? whyItAsks(set) : null}
        </p>
        {set.copies.map((copy) => (
          <CopyChoice
            key={copy.id}
            copy={copy}
            pale={set.pale}
            lines={usages[copy.id] ?? []}
            choice={choice}
            onKeep={() => onChoose({ keep: copy.path })}
          />
        ))}
        <Separate chosen={choice === "separate"} onChoose={() => onChoose("separate")} />
      </fieldset>
      <Outcome set={set} choice={choice} />
    </div>
  );
}
