import type { ReactNode } from "react";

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
    <section aria-labelledby="local" className="gutter mx-auto max-w-page py-20 wide:py-32">
      <h2 id="local" className="text-display font-bold text-balance">
        It runs on your computer.
      </h2>
      <dl className="mt-12 wide:mt-20">
        {FACTS.map(({ what, answer }) => (
          <div
            key={what}
            className="grid gap-x-12 gap-y-2 border-t-2 border-text pt-5 pb-9 wide:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] wide:pb-11"
          >
            <dt className="text-3xl font-bold">{what}</dt>
            <dd className="max-w-[48ch] text-lead text-pretty">{answer}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
