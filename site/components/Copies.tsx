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
import { Lead, Section, Title, Twice } from "./Section";

type CopiesProps = { sets: CopySet[]; unreferenced: number };

export function Copies({ sets, unreferenced }: CopiesProps) {
  return (
    <Section labelledBy="copies">
      <div data-scene="pairs">
        <Title id="copies">
          Find <Twice>duplicates.</Twice> Keep one.
        </Title>
        <Lead>
          This project saved {word(sets.length)} icons twice. Pick the file that stays, and
          Dittosaur lists the lines to change. It also lists {word(unreferenced)} files it found no
          reference to.
        </Lead>
      </div>
      <Chooser sets={sets} />
    </Section>
  );
}

function Chooser({ sets }: { sets: CopySet[] }) {
  const at = useShow(({ pair }) => pair ?? 0);
  const [choices, setChoices] = useState<Record<string, Choice>>({});
  const set = sets[at];
  const picked = set ? placeAt(set).picked : null;
  const choice = (set && choices[set.hash]) ?? (picked ? { keep: picked } : "open");
  const kept = typeof choice === "object" ? choice.keep : null;
  const stays = set?.copies.find(({ path }) => path === kept)?.id ?? null;
  useEffect(() => useShow.setState({ stays }), [stays]);
  if (!set) return null;
  const choose = (next: Choice) => {
    setChoices((old) => ({ ...old, [set.hash]: next }));
    useShow.setState({ pair: at });
  };
  return (
    <div id="choose" className="min-h-184 pt-6 wide:pt-8">
      <Sets sets={sets} at={at} />
      <p className="mt-3 max-w-[60ch] text-md text-pretty">{aboutText(set)}</p>
      <div data-scene="pair" className="mt-3 border-2 border-text">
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
    </div>
  );
}

function Sets({ sets, at }: { sets: CopySet[]; at: number }) {
  return (
    <fieldset>
      <legend className="text-md font-semibold wide:text-lg">Pick a duplicate.</legend>
      <div className="mt-2 grid max-w-103 grid-cols-7 gap-1.5 phone:gap-2">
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
