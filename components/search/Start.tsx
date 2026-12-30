import { cn } from "@/lib/cn";
import type { Kind } from "@/lib/match/kind";
import { SAMPLES } from "@/lib/search/samples";
import { problemText } from "@/lib/search/wording";
import type { SceneProps } from "./Answer";
import { NewImages, type NewImagesProps } from "./NewImages";

export type StartProps = SceneProps & Omit<NewImagesProps, "stock" | "kind">;

function help(kind: Kind, { project, problem, checking }: SceneProps): string {
  if (checking) return "Looking…";
  if (problem) return problemText(problem, project);
  const what =
    kind === "icon"
      ? "A screenshot, an image file or SVG code all work."
      : "You can also drop a file here.";
  return `You’ll see if ${project} already has it, and where it’s used. ${what}`;
}

export function Start(props: StartProps) {
  const { scene, onChooseFile, onSample } = props;
  const { kind, view } = scene;
  const isHome = view.type === "all";
  const Title = isHome ? "h1" : "h2";
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-auto p-6 [scrollbar-color:var(--color-border)_transparent] [scrollbar-width:thin]">
      <div data-paste className="flex-none">
        <Title
          className={cn(
            "-ml-0.75 text-hero-sm font-bold text-balance low:text-hero-xs",
            kind === "icon" && "full:text-hero low:full:text-hero-sm",
          )}
        >
          {kind === "icon" ? "Paste an icon" : "Paste a picture"}
        </Title>
        <p role="status" className="mt-5 max-w-[30ch] text-lg text-pretty low:mt-3.5 low:text-base">
          {help(kind, props)}
        </p>
        <button
          type="button"
          onClick={onChooseFile}
          className="mt-5 cursor-pointer bg-accent px-5 pt-3 pb-3.5 text-lg font-bold text-on-accent press hover:bg-accent-hover low:mt-3.5 low:px-4 low:pt-2.5 low:pb-3 low:text-base"
        >
          Choose a file
        </button>
      </div>
      {isHome ? <NewImages {...props} kind={kind} /> : null}
      {kind === "icon" ? <Samples onSample={onSample} /> : null}
    </div>
  );
}

function Samples({ onSample }: Pick<SceneProps, "onSample">) {
  return (
    <fieldset className="mt-auto grid w-full flex-none grid-cols-4 gap-1">
      <legend className="mb-1.5 pt-6 text-base font-bold">Try one</legend>
      {SAMPLES.map((sample) => (
        <button
          key={sample.name}
          type="button"
          title={sample.name}
          aria-label={`Try the ${sample.name} icon`}
          onClick={() => onSample(sample)}
          className="grid h-18 cursor-pointer place-items-center bg-surface inset-ring inset-ring-border press hover:bg-sunken-2 low:h-14"
        >
          {/* biome-ignore lint/performance/noImgElement: an inline svg string, not a page image */}
          <img
            src={`data:image/svg+xml,${encodeURIComponent(sample.svg)}`}
            alt=""
            className="block size-8 object-contain low:size-6"
          />
        </button>
      ))}
    </fieldset>
  );
}
