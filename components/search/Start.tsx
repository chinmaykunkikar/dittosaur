import { cn } from "@/lib/cn";
import type { Kind } from "@/lib/match/kind";
import { SAMPLES } from "@/lib/search/samples";
import { problemText } from "@/lib/search/wording";

type Props = {
  kind: Kind;
  isHome: boolean;
  project: string;
  problem: string | null;
  checking: boolean;
  onChoose: () => void;
  onSample: (sample: (typeof SAMPLES)[number]) => void;
};

function help({ kind, project, problem, checking }: Props): string {
  if (checking) return "Looking…";
  if (problem) return problemText(problem, project);
  const what =
    kind === "icon"
      ? "A screenshot, an image file or SVG code all work."
      : "You can also drop a file here.";
  return `You’ll see if ${project} already has it, and where it’s used. ${what}`;
}

export function Start(props: Props) {
  const Title = props.isHome ? "h1" : "h2";
  return (
    <div className="flex h-full flex-col items-start overflow-auto px-5 pt-4 pb-4.5 phone:p-6">
      <Title
        className={cn(
          "text-3xl font-bold text-balance phone:-ml-0.75 phone:text-hero-sm low:phone:text-hero-sm",
          props.kind === "icon" && "full:text-hero",
        )}
      >
        {props.kind === "icon" ? "Paste an icon" : "Paste a picture"}
      </Title>
      <p
        role="status"
        className="mt-2 text-base text-pretty phone:mt-5.5 phone:max-w-[30ch] phone:text-lg"
      >
        {help(props)}
      </p>
      <button
        type="button"
        onClick={props.onChoose}
        className="mt-3 cursor-pointer bg-accent px-4 pt-2 pb-2.5 text-base font-bold text-on-accent press hover:bg-accent-hover phone:mt-5 phone:px-5 phone:pt-3 phone:pb-3.5 phone:text-lg"
      >
        Choose a file
      </button>
      {props.kind === "icon" ? (
        <fieldset className="mt-auto hidden w-full grid-cols-4 gap-1 phone:grid">
          <legend className="mb-1.5 pt-6 text-base font-bold">Try one</legend>
          {SAMPLES.map((sample) => (
            <button
              key={sample.name}
              type="button"
              title={sample.name}
              aria-label={`Try the ${sample.name} icon`}
              onClick={() => props.onSample(sample)}
              className="grid aspect-square cursor-pointer place-items-center bg-surface inset-ring inset-ring-border press hover:bg-sunken-2"
            >
              {/* biome-ignore lint/performance/noImgElement: an inline svg string, not a page image */}
              <img
                src={`data:image/svg+xml,${encodeURIComponent(sample.svg)}`}
                alt=""
                className="block size-2/5 object-contain"
              />
            </button>
          ))}
        </fieldset>
      ) : null}
    </div>
  );
}
