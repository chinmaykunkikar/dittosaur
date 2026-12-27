"use client";

import { useState } from "react";
import { Check, Copy } from "@/components/icons";
import { cn } from "@/lib/cn";
import { useCopying } from "@/lib/hooks/useCopying";

type Props = { command: string; compact?: boolean; className?: string };

export function Command({ command, compact, className }: Props) {
  const [spoken, setSpoken] = useState("");
  const { copied, copy } = useCopying(setSpoken);
  const Icon = copied?.done === "Copied" ? Check : Copy;
  return (
    <button
      type="button"
      onClick={() => void copy(command)}
      className={cn(
        "group inline-flex min-h-13 max-w-full cursor-pointer items-center gap-4 bg-text py-3 pr-3 pl-5 text-left text-white press hover:bg-text-2 focus-visible:-outline-offset-5",
        className,
      )}
    >
      <code className="min-w-0 font-mono text-md wrap-anywhere">{command}</code>
      <span className="ml-auto flex flex-none items-center gap-2 text-sm font-semibold">
        <Icon size={16} strokeWidth={2.25} aria-hidden />
        <span className={cn("min-w-12", compact && "max-phone:sr-only max-phone:min-w-0")}>
          {copied ? copied.done : "Copy"}
        </span>
      </span>
      <span role="status" className="sr-only">
        {spoken}
      </span>
    </button>
  );
}
