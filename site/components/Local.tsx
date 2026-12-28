import type { ReactNode } from "react";
import { Section, Title } from "./Section";

const Path = ({ children }: { children: string }) => (
  <code className="font-mono text-[0.88em] wrap-anywhere">{children}</code>
);

const FACTS: { what: string; answer: ReactNode }[] = [
  { what: "Reads", answer: "The image files and the code in the project you open." },
  {
    what: "Keeps",
    answer: (
      <>
        Its index, in <Path>~/.dittosaur</Path> in your home folder. Delete that folder to remove
        everything Dittosaur has saved.
      </>
    ),
  },
  {
    what: "Changes",
    answer: (
      <>
        None of your images or code. <Path>npx dittosaur init</Path> is the one command that writes
        into a project: it adds a note for agents to <Path>CLAUDE.md</Path> or{" "}
        <Path>AGENTS.md</Path>.
      </>
    ),
  },
  {
    what: "Sends",
    answer: (
      <>
        Nothing. There is no account and no tracking, and the page opens on <Path>127.0.0.1</Path>.
        If a coding agent asks Dittosaur something, the answer, with its file paths, goes to that
        agent and the model behind it.
      </>
    ),
  },
];

export function Local() {
  return (
    <Section scene="laptop" labelledBy="local">
      <Title id="local">It runs on your computer.</Title>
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
