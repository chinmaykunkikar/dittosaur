"use client";

import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { PathText } from "@/components/tidy/parts";
import { useMeanings, useStock } from "@/lib/queries/stock";
import { plural, usesText } from "@/lib/search/wording";
import { type WordAnswer, wordAnswer } from "@/site/demo/words";
import { useShow } from "@/site/stage/show";
import { Jump } from "./Jump";
import { Lead, Section, Stress, Title } from "./Section";

type Answers = Record<string, WordAnswer>;
type Props = { answers: Answers; first: string; sourceId: number };

export function Words({ answers, first, sourceId }: Props) {
  const [text, setText] = useState(first);
  const asked = useDeferredValue(text.trim());
  const { said, answer } = useResult(asked, answers[asked.toLowerCase()], sourceId);
  return (
    <Section scene="words" labelledBy="words">
      <Title id="words">
        Search with your <Stress yours>own words.</Stress>
      </Title>
      <Lead>
        Type “bin” and Dittosaur finds <span className="whitespace-nowrap">kg-trash</span>. It
        corrects typos too.
      </Lead>
      <search className="mt-5 block wide:mt-8">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          maxLength={40}
          aria-label="Search this project’s icons"
          placeholder="Any word"
          className="block w-full border-b-3 border-text bg-transparent pb-1.5 text-title font-bold outline-0 placeholder:text-text-3 focus-visible:shadow-[0_4px_0_var(--color-text)]"
        />
        <div className="mt-4 flex flex-wrap gap-2">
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
      <div className="mt-5 min-h-50 wide:mt-6 wide:min-h-56">
        <p role="status" className={answer ? "text-xl font-bold" : "text-md"}>
          {said}
        </p>
        {answer ? <Found answer={answer} /> : null}
      </div>
    </Section>
  );
}

type Result = { said: string; answer: WordAnswer | null };

function useResult(asked: string, ready: WordAnswer | undefined, sourceId: number): Result {
  const isLive = asked !== "" && !ready;
  const stock = useStock(isLive ? sourceId : 0);
  const meanings = useMeanings(isLive);
  const live = useMemo(
    () =>
      isLive && stock.data && meanings.data ? wordAnswer(asked, stock.data, meanings.data) : null,
    [isLive, asked, stock.data, meanings.data],
  );
  const answer = ready ?? live;
  if (!asked) return { said: "Type a word to search this project’s icons.", answer: null };
  if (answer) return { said: answer.title, answer };
  if (stock.isError || meanings.isError) {
    return { said: "The word list didn’t load. Try one of the words above.", answer: null };
  }
  return { said: "Loading the word list…", answer: null };
}

function Found({ answer }: { answer: WordAnswer }) {
  const { groups, more } = answer;
  useEffect(() => {
    useShow.setState({ words: groups.flatMap(({ items }) => items.map(({ id }) => id)) });
  }, [groups]);
  return (
    <>
      {groups.map((group) => (
        <section key={group.title} className="mt-3">
          {group.title ? <h3 className="text-md font-semibold">{group.title}</h3> : null}
          <ul>
            {group.items.map(({ id, name, uses, maybe }) => (
              <li
                key={id}
                className="flex items-baseline justify-between gap-5 border-b border-border py-1.5 text-md"
              >
                <code className="min-w-0 font-mono text-sm wrap-anywhere">
                  <PathText path={name} />
                </code>
                <span className="flex-none text-sm text-text-3">{usesText({ uses, maybe })}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {groups.length === 0 ? <NoneNamed /> : null}
      {more > 0 ? (
        <p className="mt-3 text-sm text-text-3">{plural(more, "more icon")} in the full demo</p>
      ) : null}
    </>
  );
}

function NoneNamed() {
  return (
    <p className="mt-2 max-w-[48ch] text-md text-pretty">
      If you have the icon,{" "}
      <Jump to="ask" className="font-bold underline decoration-2 underline-offset-4">
        paste it at the top of the page
      </Jump>{" "}
      to compare its shape.
    </p>
  );
}
