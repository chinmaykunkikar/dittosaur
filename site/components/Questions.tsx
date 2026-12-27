import type { ReactNode } from "react";

type Props = { drawings: number; fromPackage: number };
type Entry = { ask: string; answer: ReactNode };

const entries = ({ drawings, fromPackage }: Props): Entry[] => [
  {
    ask: "What can’t it see?",
    answer: `Icons that are drawn inside a component, and icons that come from a package such as lucide-react. It only compares files, but it counts what it left out: in the project on this page, ${drawings} code files draw their own SVG and ${fromPackage} use lucide-react, and Dittosaur says so next to its answer.`,
  },
  {
    ask: "How far can I trust a match?",
    answer:
      "You can check it yourself, because both drawings are on screen, one over the other. “Already has it” means the shapes match. “May have it” means the same thing drawn another way, so you decide. A screenshot that cuts the icon off often finds nothing, so leave a little room around it.",
  },
  {
    ask: "Can I delete the files with no reference?",
    answer:
      "Check them first. Dittosaur found no line that leads to them, but code can build a path from pieces, and files such as favicons are loaded by their location. You get a list, with instructions for your agent to check each file.",
  },
  {
    ask: "Does it only work with SVG?",
    answer:
      "No. It reads SVG, PNG, JPEG, WebP and GIF. Photos and illustrations have their own tab, where a picture is found even after it was resized or cropped. The example on this page uses only SVG files.",
  },
  {
    ask: "Do I need a coding agent?",
    answer:
      "No. The page does everything without one. An agent is useful for two jobs: checking before it adds an icon, and carrying out a merge you decided on.",
  },
  {
    ask: "What does it cost?",
    answer: "Nothing. The code is open source under the MIT licence.",
  },
];

export function Questions(props: Props) {
  return (
    <section
      aria-labelledby="questions"
      className="gutter mx-auto grid max-w-page gap-x-12 gap-y-10 py-20 wide:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] wide:py-32"
    >
      <h2 id="questions" className="text-title font-bold text-balance">
        Questions
      </h2>
      <div className="border-t-2 border-text">
        {entries(props).map(({ ask, answer }, i) => (
          <details key={ask} open={i === 0} className="group unfolds border-b border-border-2">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-lead font-bold [&::-webkit-details-marker]:hidden">
              {ask}
              <span aria-hidden className="relative size-4 flex-none">
                <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-text" />
                <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 rotate-90 bg-text transition-transform duration-200 ease-out-quart group-open:rotate-0" />
              </span>
            </summary>
            <p className="max-w-[62ch] pr-10 pb-7 text-md leading-normal text-pretty">{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
