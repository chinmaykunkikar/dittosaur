import Link from "next/link";
import { Command } from "./Command";
import { AGENT_COMMAND, COMMAND, NOTE_COMMAND, README, REPO } from "./links";
import { Lead, Section } from "./Section";

const LINK =
  "font-semibold whitespace-nowrap underline decoration-2 underline-offset-4 hover:decoration-yours";
const WAY_OUT = "underline decoration-2 underline-offset-6";
const TEXT = "mt-2.5 max-w-[56ch] text-md text-pretty";

export function Start() {
  return (
    <Section scene="dinosaur" id="start" labelledBy="start-title">
      <h2 id="start-title" className="text-opening font-bold text-balance">
        Check before you add.
      </h2>
      <Lead>Run it in your project folder.</Lead>
      <Command
        command={COMMAND}
        className="mt-4 w-full [&_code]:text-xl phone:[&_code]:text-2xl wide:mt-5"
      />
      <p className={TEXT}>
        Opens in your browser. Runs on macOS, Linux and Windows. Needs{" "}
        <a href="https://nodejs.org" className={LINK}>
          Node 24
        </a>{" "}
        or newer.
      </p>
      <h3 className="mt-7 text-xl font-bold">For your agent</h3>
      <Command command={AGENT_COMMAND} className="mt-3 w-full" />
      <p className={TEXT}>
        Adds Dittosaur to Claude Code. For other agents, use{" "}
        <code className="font-mono text-sm whitespace-nowrap">npx -y dittosaur mcp</code>.
      </p>
      <Command command={NOTE_COMMAND} className="mt-4 w-full" />
      <p className={TEXT}>
        Adds a note to <code className="font-mono text-sm">CLAUDE.md</code> or{" "}
        <code className="font-mono text-sm">AGENTS.md</code>, so agents check before they add an
        icon.{" "}
        <a href={README} className={LINK}>
          Read the documentation
        </a>
      </p>
      <div className="mt-7 flex flex-wrap gap-x-8 gap-y-3 text-lead font-semibold">
        <Link href="/try/" className={WAY_OUT}>
          Open the full demo
        </Link>
        <a href={REPO} className={WAY_OUT}>
          Read the source
        </a>
      </div>
    </Section>
  );
}
