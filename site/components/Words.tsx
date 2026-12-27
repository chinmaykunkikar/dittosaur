"use client";

import { useDeferredValue, useRef, useState } from "react";
import { Thumb } from "@/components/search/Thumb";
import { PathText } from "@/components/tidy/parts";
import { cn } from "@/lib/cn";
import { useMeanings, useStock } from "@/lib/queries/stock";
import { plural, usesText } from "@/lib/search/wording";
import { type Shown, type WordAnswer, wordAnswer } from "@/site/demo/words";

type Answers = Record<string, WordAnswer>;
type Props = { answers: Answers; first: string; sourceId: number };

export function Words({ answers, first, sourceId }: Props) {
  const field = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(first);
  const asked = useDeferredValue(text.trim());
  const ready = answers[asked.toLowerCase()];
  return (
    <section aria-labelledby="words" className="mt-24 bg-yours wide:mt-36 driven:mt-0">
      <div className="gutter mx-auto max-w-page py-16 wide:py-24 driven:pt-6">
        <div className="grid gap-x-12 gap-y-6 wide:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] wide:items-end">
          <h2 id="words" className="text-title font-bold text-balance">
            Search with your own words.
          </h2>
          <p className="max-w-[48ch] text-lead text-pretty">
            Type “bin” and you find kg-trash. Dittosaur knows which words mean the same thing, and
            it corrects typos.
          </p>
        </div>
        <search className="mt-12 block wide:mt-16">
          <input
            ref={field}
            value={text}
            onChange={(e) => setText(e.target.value)}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            maxLength={40}
            aria-label="Search this project’s icons"
            placeholder="Any word"
            className="block w-full border-b-3 border-text bg-transparent pb-2 text-display font-bold outline-0 placeholder:text-text/75 focus-visible:shadow-[0_4px_0_var(--color-text)]"
          />
          <div className="mt-6 flex flex-wrap gap-2">
            {Object.keys(answers).map((word) => (
              <button
                key={word}
                type="button"
                aria-pressed={asked === word}
                onClick={() => setText(word)}
                className="h-11 cursor-pointer px-4 text-md font-semibold inset-ring-2 inset-ring-text press hover:bg-text hover:text-white focus-visible:-outline-offset-5 aria-pressed:bg-text aria-pressed:text-white"
              >
                {word}
              </button>
            ))}
          </div>
        </search>
        <div className="mt-10 min-h-76 wide:min-h-60">
          {asked && ready ? <Found answer={ready} /> : null}
          {asked && !ready ? <Live text={asked} sourceId={sourceId} /> : null}
          {asked ? null : <p className="text-md">Type a word to search this project’s icons.</p>}
        </div>
      </div>
    </section>
  );
}

function Live({ text, sourceId }: { text: string; sourceId: number }) {
  const stock = useStock(sourceId);
  const meanings = useMeanings();
  if (stock.isError || meanings.isError) {
    return <p className="text-md">The word list didn’t load. Try one of the words above.</p>;
  }
  if (!stock.data || !meanings.data) return <p className="text-md">Loading the word list…</p>;
  return <Found answer={wordAnswer(text, stock.data, meanings.data)} />;
}

function Found({ answer: { title, groups, more } }: { answer: WordAnswer }) {
  return (
    <>
      <p role="status" className="text-xl font-bold">
        {title}
      </p>
      {groups.map((group) => (
        <section key={group.title} className="mt-5">
          {group.title ? <h3 className="mb-3 text-md font-semibold">{group.title}</h3> : null}
          <ul className="grid gap-x-8 gap-y-5 wide:grid-cols-2 full:grid-cols-3">
            {group.items.map((icon, i) => (
              <Hit key={icon.id} icon={icon} late={group.from + i > 2} />
            ))}
          </ul>
        </section>
      ))}
      {groups.length === 0 ? <NoneNamed /> : null}
      {more > 0 ? (
        <p className="mt-6 text-md">{plural(more, "more icon")} in the full demo</p>
      ) : null}
    </>
  );
}

function NoneNamed() {
  return (
    <p className="mt-3 max-w-[48ch] text-lead text-pretty">
      If you have the drawing,{" "}
      <a href="#ask" className="font-bold underline decoration-2 underline-offset-6">
        paste it at the top of the page
      </a>{" "}
      and Dittosaur compares the shape. That works without a name.
    </p>
  );
}

function Hit({ icon, late }: { icon: Shown; late: boolean }) {
  return (
    <li className={cn("flex min-w-0 items-center gap-5", late && "hidden phone:flex")}>
      <div className="grid size-28 flex-none place-items-center bg-white wide:size-36">
        <Thumb
          src={`/demo/files/${icon.id}.svg`}
          pale={icon.pale}
          className="size-14 wide:size-18"
        />
      </div>
      <div className="min-w-0">
        <p className="text-lead font-bold wrap-anywhere">
          <PathText path={icon.name} />
        </p>
        <p className="mt-1.5 font-mono text-2xs wrap-anywhere">
          <PathText path={icon.path.slice(0, icon.path.lastIndexOf("/"))} />
        </p>
        <p className="mt-1.5 text-sm">{usesText(icon)}</p>
      </div>
    </li>
  );
}
