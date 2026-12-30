import { PathText } from "@/components/tidy/parts";
import { Jump } from "./Jump";
import { Lead, Section, Title } from "./Section";

export function Agents({ say }: { say: string }) {
  const [verdict = "", file = "", ...rest] = say.split(/(?<=:) |(?<=\.svg\.) /);
  return (
    <Section scene="stars" id="agents" labelledBy="agents-title">
      <Title id="agents-title">Let your agent check first.</Title>
      <Lead>
        A coding agent that searches file names for “star” misses the outline one. Dittosaur finds
        it by its shape.
      </Lead>
      <pre className="mt-6 bg-text p-4 font-mono text-sm whitespace-pre-wrap wrap-anywhere text-white">
        {'find_similar_asset({ svg: "<svg … lucide-star …>" })'}
      </pre>
      <blockquote className="border-2 border-t-0 border-text p-4">
        <p className="text-xl font-bold">
          {verdict}
          <code className="mt-1.5 block font-mono text-sm font-normal wrap-anywhere">
            <PathText path={file} />
          </code>
        </p>
        <p className="mt-2 text-md">{rest.join(" ")}</p>
      </blockquote>
      <p className="mt-3 text-sm text-text-3">
        A recorded answer, for the star from the Lucide icon set.
      </p>
      <p className="mt-5 text-md text-pretty">
        Works with Claude Code and any agent that supports MCP.{" "}
        <Jump
          to="start"
          className="font-bold whitespace-nowrap underline decoration-2 underline-offset-4"
        >
          Set up your agent
        </Jump>
      </p>
    </Section>
  );
}
