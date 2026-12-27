import type { Kind } from "@/lib/match/kind";
import { SAMPLES } from "@/lib/search/samples";
import { problemText } from "@/lib/search/wording";
import { TextLink } from "../tidy/parts";

type Props = {
  kind: Kind;
  isHome: boolean;
  project: string;
  problem: string | null;
  checking: boolean;
  onChooseFile: () => void;
  onSample: (sample: (typeof SAMPLES)[number]) => void;
};

export function PasteLine(props: Props) {
  const { kind, isHome, project, problem, checking, onChooseFile, onSample } = props;
  const Title = isHome ? "h1" : "h2";
  let help = `to see if ${project} already has it`;
  if (problem) help = problemText(problem, project);
  if (checking) help = "Looking…";
  return (
    <div
      data-paste
      className="absolute inset-x-0 bottom-0 z-2 flex min-h-12 items-center gap-x-4 border-t border-border bg-surface px-4 py-2 phone:px-5"
    >
      <div role="status" className="min-w-0 text-base">
        {problem ? null : (
          <Title className="inline font-bold">
            {kind === "icon" ? "Paste an icon" : "Paste a picture"}
          </Title>
        )}{" "}
        <span className={problem ? "font-semibold" : "text-text-3 max-phone:sr-only"}>{help}</span>
      </div>
      <TextLink onClick={onChooseFile} className="flex-none text-base">
        Choose a file
      </TextLink>
      {kind === "icon" ? (
        <fieldset className="ml-auto hidden flex-none items-center gap-1 phone:flex">
          <legend className="float-left mr-2 text-sm text-text-3">Try one</legend>
          {SAMPLES.map((sample) => (
            <button
              key={sample.name}
              type="button"
              title={sample.name}
              aria-label={`Try the ${sample.name} icon`}
              onClick={() => onSample(sample)}
              className="grid size-8 cursor-pointer place-items-center press hover:bg-sunken-2"
            >
              {/* biome-ignore lint/performance/noImgElement: an inline svg string, not a page image */}
              <img
                src={`data:image/svg+xml,${encodeURIComponent(sample.svg)}`}
                alt=""
                className="block size-5 object-contain"
              />
            </button>
          ))}
        </fieldset>
      ) : null}
    </div>
  );
}
