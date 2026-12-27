import { cn } from "@/lib/cn";
import { useLingering } from "@/lib/hooks/useLingering";
import type { Reading } from "@/lib/queries/indexer-status";

const LEAVING_MS = 120;

type Props = { reading: Reading | null; isFirst: boolean };

function lineText({ label, hasEnded }: Reading, isFirst: boolean): string {
  if (hasEnded) return isFirst ? "Ready" : `${label} is up to date`;
  return isFirst
    ? "Reading the code to find where each image is used"
    : `Checking ${label} for changes`;
}

export function ReadingLine({ reading, isFirst }: Props) {
  const { shown, leaving } = useLingering(reading, LEAVING_MS);
  if (!shown) return null;
  const { error, label } = shown;
  return (
    <p
      role={error ? "alert" : "status"}
      className={cn(
        "flex-none truncate border-t border-border bg-surface px-5 py-2 text-sm transition-[translate] duration-200 ease-out-quart starting:translate-y-full phone:absolute phone:right-0 phone:bottom-12 phone:z-1 phone:h-9 phone:max-w-full phone:border-l group-has-[[data-tidy],[data-colours]]/shell:phone:right-auto group-has-[[data-tidy],[data-colours]]/shell:phone:bottom-0 group-has-[[data-tidy],[data-colours]]/shell:phone:left-0 group-has-[[data-tidy],[data-colours]]/shell:phone:z-11 group-has-[[data-tidy],[data-colours]]/shell:phone:border-r group-has-[[data-tidy],[data-colours]]/shell:phone:border-l-0",
        leaving && "translate-y-full duration-120",
      )}
    >
      {error ? (
        <span className="text-danger-text">
          Couldn’t read {label}: {error}
        </span>
      ) : (
        lineText(shown, isFirst)
      )}
    </p>
  );
}
