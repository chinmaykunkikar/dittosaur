import { PathText } from "@/components/tidy/parts";
import type { StockImage } from "@/lib/db/queries/stock";
import { Print } from "./Poster";

const WHOLE = { x: 0.5, y: 0.5, side: 1 };

type Answer = { say: string };
type Props = { stars: { filled: StockImage; outline: StockImage }; answer: Answer };

export function Agents({ stars, answer }: Props) {
  const [verdict = "", file = "", ...rest] = answer.say.split(/(?<=:) |(?<=\.svg\.) /);
  return (
    <section
      id="agents"
      aria-labelledby="agents-title"
      className="bg-theirs text-white driven:scroll-mt-20"
    >
      <div className="gutter mx-auto max-w-page py-20 wide:py-32 driven:pt-6">
        <div className="grid gap-x-12 gap-y-6 wide:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] wide:items-end">
          <h2 id="agents-title" className="text-title font-bold text-balance">
            Let your coding agent check first.
          </h2>
          <p className="max-w-[48ch] text-lead text-pretty">
            An agent that searches this project’s file names for “star” finds the filled one. It
            misses the outline, saved as{" "}
            <span className="whitespace-nowrap">kg-card-type-product</span>.
          </p>
        </div>
        <div className="mt-14 grid gap-x-12 gap-y-14 wide:mt-20 wide:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
          <div className="grid grid-cols-2 gap-x-[8%] self-start">
            <Star icon={stars.filled} note="Found by its name" faded />
            <Star icon={stars.outline} note="Found by its shape" />
          </div>
          <div className="self-start">
            <p className="text-md">
              With Dittosaur, the agent passes in the SVG it was about to add:
            </p>
            <pre className="mt-4 bg-text p-5 font-mono text-sm whitespace-pre-wrap wrap-anywhere">
              {'find_similar_asset({ svg: "<svg … lucide-star …>" })'}
            </pre>
            <blockquote className="bg-white p-5 text-text phone:p-6">
              <p className="text-xl font-bold">
                {verdict}
                <code className="mt-2 block font-mono text-sm font-normal wrap-anywhere">
                  <PathText path={file} />
                </code>
              </p>
              <p className="mt-3 text-md">{rest.join(" ")}</p>
            </blockquote>
            <p className="mt-4 text-sm">
              Dittosaur’s own answer, recorded with the star from Lucide, an icon set.
            </p>
          </div>
        </div>
        <p className="mt-14 text-lead text-pretty wide:mt-20">
          One command adds Dittosaur to Claude Code, and any agent that speaks MCP can use it.{" "}
          <a href="#start" className="font-bold underline decoration-2 underline-offset-6">
            Set up your agent
          </a>
        </p>
      </div>
    </section>
  );
}

type StarProps = { icon: StockImage; note: string; faded?: boolean };

function Star({ icon, note, faded }: StarProps) {
  return (
    <figure className="min-w-0">
      <div className="aspect-square">
        <Print
          href={`/demo/files/${icon.id}.svg`}
          plate={WHOLE}
          ink={faded ? "fill-text" : "fill-white"}
        />
      </div>
      <figcaption className="mt-5">
        <code className="font-mono text-sm wrap-anywhere">
          {icon.path.slice(icon.path.lastIndexOf("/") + 1)}
        </code>
        <span className="mt-1 block text-md font-semibold">{note}</span>
      </figcaption>
    </figure>
  );
}
