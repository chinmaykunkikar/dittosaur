import type { ReactNode } from "react";
import { word } from "@/lib/tidy/wording";
import { Section, Title } from "./Section";

type Props = { unreferenced: number };
type Entry = { ask: string; answer: ReactNode };

const entries = ({ unreferenced }: Props): Entry[] => [
  {
    ask: "Can I trust a match?",
    answer:
      "You can check it: both icons are on screen, one over the other. “Already has it” means the shapes match. “Very like it” and “may have it” leave the choice to you.",
  },
  {
    ask: "Does it find icons I can delete?",
    answer: `It lists the files it found no reference to, ${word(unreferenced)} in this project. Check each one before you delete it, because code can build a path from pieces.`,
  },
  {
    ask: "Is it only for SVG icons?",
    answer:
      "No. It also reads PNG, JPEG, WebP and GIF. Photos and illustrations have their own tab, and so do the colours in your code.",
  },
  {
    ask: "How long does the first scan take?",
    answer:
      "Three seconds for this project, and ten for one with 3,300 images, both on an Apple M5. After that it only reads what changed. The first run also downloads Dittosaur, which takes up about 130 MB.",
  },
  {
    ask: "What does it cost?",
    answer: "Nothing. It’s open source, under the MIT licence.",
  },
];

export function Questions(props: Props) {
  return (
    <Section scene="question" labelledBy="questions">
      <Title id="questions">Questions</Title>
      <div className="mt-6 border-t-2 border-text wide:mt-8">
        {entries(props).map(({ ask, answer }, i) => (
          <details key={ask} open={i === 0} className="group unfolds border-b border-border-2">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-4 text-lg font-bold [&::-webkit-details-marker]:hidden">
              {ask}
              <span aria-hidden className="relative size-4 flex-none">
                <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-text" />
                <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 rotate-90 bg-text transition-transform duration-200 ease-out-quart group-open:rotate-0" />
              </span>
            </summary>
            <p className="max-w-[62ch] pr-10 pb-5 text-md leading-normal text-pretty">{answer}</p>
          </details>
        ))}
      </div>
    </Section>
  );
}
