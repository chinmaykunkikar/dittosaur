import { PathText } from "@/components/tidy/parts";
import { Lead, Section, Title } from "./Section";

export function Agents({ say }: { say: string }) {
  const [verdict = "", file = "", ...rest] = say.split(/(?<=:) |(?<=\.svg\.) /);
  return (
    <Section scene="stars" id="agents" labelledBy="agents-title">
      <Title id="agents-title">Let your coding agent check first.</Title>
      <Lead>
        An agent that searches this project’s file names for “star” finds the filled one. It misses
        the outline, saved as <span className="whitespace-nowrap">kg-card-type-product</span>.
      </Lead>
      <p className="mt-5 text-md">
        With Dittosaur, the agent passes in the SVG it was about to add:
      </p>
      <pre className="mt-3 bg-text p-4 font-mono text-sm whitespace-pre-wrap wrap-anywhere text-white">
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
        Dittosaur’s own answer, recorded with the star from Lucide, an icon set.
      </p>
      <p className="mt-5 text-md text-pretty">
        One command adds Dittosaur to Claude Code, and any agent that speaks MCP can use it.{" "}
        <a href="#start" className="font-bold underline decoration-2 underline-offset-4">
          Set up your agent
        </a>
      </p>
    </Section>
  );
}
