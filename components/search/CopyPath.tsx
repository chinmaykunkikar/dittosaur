import { Fragment } from "react";
import { cn } from "@/lib/cn";
import type { Copied } from "@/lib/hooks/useCopying";
import { TextLink } from "../tidy/parts";

export function LongPath({ path, className }: { path: string; className: string }) {
  return (
    <code className={cn("block font-mono leading-snug wrap-anywhere", className)}>
      {path.split(/(?<=\/)/).map((part, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: the folders of one path never reorder
        <Fragment key={i}>
          {part}
          <wbr />
        </Fragment>
      ))}
    </code>
  );
}

export type CopyProps = {
  path: string;
  copied: Copied | null;
  onCopyText: (text: string) => void;
  label?: string;
};

export function CopyLink({ path, copied, onCopyText, label = "Copy this path" }: CopyProps) {
  const done = copied?.text === path && copied.done;
  return (
    <p className="mt-1 text-sm">
      <TextLink onClick={() => onCopyText(path)}>{done || label}</TextLink>
    </p>
  );
}
