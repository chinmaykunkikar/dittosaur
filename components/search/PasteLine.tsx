import type { Kind } from "@/lib/match/kind";
import { problemText } from "@/lib/search/wording";
import { TextLink } from "../tidy/parts";

type Props = {
  kind: Kind;
  isHome: boolean;
  project: string;
  problem: string | null;
  checking: boolean;
  onChooseFile: () => void;
};

export function PasteLine(props: Props) {
  const { kind, isHome, project, problem, checking, onChooseFile } = props;
  const Title = isHome ? "h1" : "h2";
  let help = `to see if ${project} already has it`;
  if (problem) help = problemText(problem, project);
  if (checking) help = "Looking…";
  return (
    <div
      data-paste
      className="absolute inset-x-0 bottom-0 z-2 flex min-h-12 items-center gap-x-4 border-t border-border bg-surface px-4 py-2"
    >
      <div role="status" className="min-w-0 text-base">
        {problem ? null : (
          <Title className="inline font-bold">
            {kind === "icon" ? "Paste an icon" : "Paste a picture"}
          </Title>
        )}{" "}
        <span className={problem ? "font-semibold" : "sr-only"}>{help}</span>
      </div>
      <TextLink onClick={onChooseFile} className="flex-none text-base">
        Choose a file
      </TextLink>
    </div>
  );
}
