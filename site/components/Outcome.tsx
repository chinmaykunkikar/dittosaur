"use client";

import { useState } from "react";
import { Check, Copy } from "@/components/icons";
import { PathText } from "@/components/tidy/parts";
import { useCopying } from "@/lib/hooks/useCopying";
import { mergeBrief } from "@/lib/tidy/brief";
import {
  type Change,
  type Choice,
  type CopySet,
  changesFor,
  openLines,
  withChoice,
} from "@/lib/tidy/status";
import { goText, openText } from "@/lib/tidy/wording";

type Props = { set: CopySet; choice: Choice };

export function Outcome({ set, choice }: Props) {
  const keeps = typeof choice === "object";
  return (
    <div className="border-t-2 border-text">
      <div className="p-4 phone:px-5" aria-live="polite">
        {choice === "open" ? (
          <p className="text-md">Choose a file to see which lines would change.</p>
        ) : null}
        {choice === "separate" ? (
          <p className="text-md">
            <strong className="block text-xl font-bold">Nothing changes.</strong>
            <span className="mt-1.5 block">
              Dittosaur remembers it and won’t ask about them again.
            </span>
          </p>
        ) : null}
        {keeps ? <Changes set={withChoice(set, choice)} /> : null}
      </div>
      {keeps ? <Brief text={mergeBrief("this project", [withChoice(set, choice)])} /> : null}
    </div>
  );
}

function Changes({ set }: { set: CopySet }) {
  const changes = changesFor(set);
  const { likely, unclear } = openLines(set);
  const open = likely.length + unclear.length;
  return (
    <>
      <h3 className="text-xl font-bold">
        {goText(set.copies.length - 1, changes.length, open).join(" ")}
      </h3>
      {open > 0 ? (
        <p className="mt-1.5 text-md text-pretty">{openText(open, changes.length > 0)}</p>
      ) : null}
      <ul>
        {changes.map((change) => (
          <Line key={`${change.file}:${change.line}:${change.old}`} {...change} />
        ))}
      </ul>
    </>
  );
}

function Line({ file, line, old, next }: Change) {
  return (
    <li className="mt-3 font-mono text-2xs">
      <p className="text-text-3 wrap-anywhere">
        <PathText path={file} />:{line}
      </p>
      <p className="mt-1.5 bg-sunken px-2.5 py-1.5 wrap-anywhere">
        <span className="sr-only">Before: </span>
        <del className="decoration-text-4">{old}</del>
      </p>
      <p className="bg-sunken-2 px-2.5 py-1.5 font-semibold wrap-anywhere">
        <span className="sr-only">After: </span>
        {next ?? "Your agent will work this one out."}
      </p>
    </li>
  );
}

function Brief({ text }: { text: string }) {
  const [spoken, setSpoken] = useState("");
  const { copied, copy } = useCopying(setSpoken);
  const Icon = copied?.done === "Copied" ? Check : Copy;
  return (
    <div className="border-t border-border">
      <details>
        <summary className="flex min-h-12 cursor-pointer items-center px-5 text-md font-semibold underline decoration-2 underline-offset-6 hover:decoration-yours focus-visible:-outline-offset-5 phone:px-5">
          Read the instructions Dittosaur writes
        </summary>
        <pre className="border-t border-border bg-sunken p-5 font-mono text-2xs whitespace-pre-wrap wrap-anywhere phone:p-5">
          {text}
        </pre>
      </details>
      <button
        type="button"
        onClick={() => void copy(text, "the instructions")}
        className="flex h-13 w-full cursor-pointer items-center justify-between bg-text px-5 text-md font-semibold text-white press [--press:0.99] hover:bg-text-2 focus-visible:-outline-offset-5 phone:px-5"
      >
        {copied ? copied.done : "Copy the instructions"}
        <Icon size={18} strokeWidth={2.25} aria-hidden />
      </button>
      <span role="status" className="sr-only">
        {spoken}
      </span>
    </div>
  );
}
