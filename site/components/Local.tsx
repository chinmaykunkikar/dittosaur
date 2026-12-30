import type { ReactNode } from "react";
import { Section, Title } from "./Section";

const Path = ({ children }: { children: string }) => (
  <code className="font-mono text-[0.88em] wrap-anywhere">{children}</code>
);

const FACTS: { what: string; answer: ReactNode }[] = [
  { what: "Reads", answer: "The images and code in the project you open." },
  {
    what: "Skips",
    answer:
      "Icons drawn inside components, and icons from packages like lucide-react. It counts the files that use them.",
  },
  {
    what: "Keeps",
    answer: (
      <>
        An index in <Path>~/.dittosaur</Path>. To remove it, run <Path>npx dittosaur stop</Path> and
        delete that folder.
      </>
    ),
  },
  {
    what: "Changes",
    answer: "None of your images or code.",
  },
  {
    what: "Sends",
    answer:
      "Nothing. No account, no tracking. If your agent asks Dittosaur something, its model sees the answer.",
  },
];

export function Local() {
  return (
    <Section scene="laptop" labelledBy="local">
      <Title id="local">Local-first. It runs on your computer.</Title>
      <dl className="mt-6 wide:mt-8">
        {FACTS.map(({ what, answer }) => (
          <div
            key={what}
            className="grid gap-x-6 gap-y-1 border-t-2 border-text pt-3 pb-5 phone:grid-cols-[7rem_minmax(0,1fr)]"
          >
            <dt className="text-xl font-bold">{what}</dt>
            <dd className="max-w-[52ch] text-md text-pretty">{answer}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}
