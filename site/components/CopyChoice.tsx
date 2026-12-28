import type { ReactNode } from "react";
import { Thumb } from "@/components/search/Thumb";
import { PathText } from "@/components/tidy/parts";
import { cn } from "@/lib/cn";
import { usesText } from "@/lib/search/wording";
import { nameOf } from "@/lib/tidy/brief";
import type { Choice, Copy } from "@/lib/tidy/status";

type CopyProps = {
  copy: Copy;
  pale: boolean;
  choice: Choice;
  onKeep: () => void;
};

function labelFor(choice: Choice, path: string): string {
  if (choice === "open") return "Keep";
  return choice === "separate" || (typeof choice === "object" && choice.keep === path)
    ? "Stays"
    : "To delete";
}

export function CopyChoice({ copy, pale, choice, onKeep }: CopyProps) {
  const label = labelFor(choice, copy.path);
  return (
    <Row
      chosen={typeof choice === "object" && choice.keep === copy.path}
      onChoose={onKeep}
      label={label}
      filled={label === "Stays"}
    >
      <Thumb src={`/demo/files/${copy.id}.svg`} pale={pale} className="size-11 flex-none" />
      <span className="min-w-0 flex-1">
        <span className="block text-lg font-bold wrap-anywhere">
          <PathText path={nameOf(copy.path)} />
        </span>
        <span className="mt-1 block font-mono text-2xs text-text-3 wrap-anywhere">
          <PathText path={copy.path.slice(0, copy.path.lastIndexOf("/"))} />
        </span>
        <span className="mt-1.5 block text-sm">
          {usesText({ uses: copy.uses, maybe: copy.open.length })}
        </span>
      </span>
    </Row>
  );
}

export function Separate({ chosen, onChoose }: { chosen: boolean; onChoose: () => void }) {
  return (
    <Row
      chosen={chosen}
      onChoose={onChoose}
      label={chosen ? "Chosen" : "Keep both"}
      filled={chosen}
    >
      <span className="flex-1 text-lg font-bold">They’re separate on purpose</span>
    </Row>
  );
}

type RowProps = {
  chosen: boolean;
  label: string;
  filled: boolean;
  onChoose: () => void;
  children: ReactNode;
};

function Row({ chosen, label, filled, onChoose, children }: RowProps) {
  return (
    <label
      className={cn(
        "group flex cursor-pointer items-start gap-5 border-t border-border p-4 transition-colors duration-120 has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 phone:px-5",
        chosen ? "bg-surface" : "bg-sunken hover:bg-sunken-2",
      )}
    >
      <input type="radio" name="stays" checked={chosen} onChange={onChoose} className="sr-only" />
      {children}
      <span
        aria-hidden
        className={cn(
          "min-w-18 flex-none transition-[scale] duration-160 ease-out-quart group-active:scale-[0.97] px-3 py-1.5 text-center text-sm font-semibold",
          filled ? "bg-text text-white" : "inset-ring inset-ring-border-2",
        )}
      >
        {label}
      </span>
    </label>
  );
}
