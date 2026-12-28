import { Command } from "./Command";
import { AGENT_COMMAND, COMMAND, NOTE_COMMAND, README } from "./links";
import { Section, Stress, Title } from "./Section";

const LINK = "font-semibold underline decoration-2 underline-offset-4 hover:decoration-yours";
const TEXT = "mt-2.5 max-w-[56ch] text-md text-pretty";

export function Start() {
  return (
    <Section scene="prompt" id="start" labelledBy="start-title">
      <Title id="start-title">
        Run it in your <Stress yours>project folder.</Stress>
      </Title>
      <Command
        command={COMMAND}
        className="mt-6 w-full [&_code]:text-xl phone:[&_code]:text-2xl wide:mt-8"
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
        Adds a note to the project, so agents check before they add an icon.{" "}
        <a href={README} className={LINK}>
          Read the documentation
        </a>
      </p>
    </Section>
  );
}
