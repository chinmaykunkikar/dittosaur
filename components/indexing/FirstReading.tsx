import type { Reading } from "@/lib/queries/indexer-status";
import { plural } from "@/lib/search/wording";

type Props = { reading: Reading; onRetry?: () => void };

function progressText({ images }: Reading): string {
  if (images === null) return "Looking for image files.";
  if (images === 0) return "No image files found so far.";
  return `${plural(images, "image")} found. Drawing each one, so yours can be compared with it.`;
}

export function FirstReading({ reading, onRetry }: Props) {
  const { label, error, log } = reading;
  if (error) {
    return (
      <main role="alert" className="m-auto w-full max-w-140 p-8">
        <h1 className="text-3xl font-bold text-balance">Couldn’t read {label}</h1>
        <p className="mt-4 text-lg text-pretty">{error}</p>
        {log.length > 0 ? (
          <pre className="mt-5 max-h-60 overflow-auto bg-sunken p-4 font-mono text-2xs leading-relaxed whitespace-pre-wrap">
            {log.join("\n")}
          </pre>
        ) : null}
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="press mt-5 cursor-pointer bg-accent px-5 pt-3 pb-3.5 text-lg font-bold text-on-accent hover:bg-accent-hover"
          >
            Try again
          </button>
        ) : null}
      </main>
    );
  }
  return (
    <main className="m-auto w-full max-w-140 p-8">
      <h1 className="text-hero-xs font-bold text-balance phone:text-hero-sm">Reading {label}</h1>
      <p role="status" className="mt-4 text-lg text-pretty tabular-nums">
        {progressText(reading)}
      </p>
    </main>
  );
}
