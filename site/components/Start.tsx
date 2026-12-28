import { Command } from "./Command";
import { AGENT_COMMAND, COMMAND, NOTE_COMMAND, README } from "./links";
import { Section, Title } from "./Section";

const LINK = "font-semibold underline decoration-2 underline-offset-4 hover:decoration-yours";
const TEXT = "mt-2.5 max-w-[56ch] text-md text-pretty";

export function Start() {
  return (
    <Section scene="prompt" id="start" labelledBy="start-title">
      <Title id="start-title">Run it in your project folder.</Title>
      <Command
        command={COMMAND}
        className="mt-6 w-full [&_code]:text-xl phone:[&_code]:text-2xl wide:mt-8"
      />
      <p className={TEXT}>
        It reads the project and opens the page in your browser. Paste an icon, or start typing. You
        need{" "}
        <a href="https://nodejs.org" className={LINK}>
          Node 24
        </a>{" "}
        or newer, on macOS, Linux or Windows. Nothing else to install, and no account.
      </p>
      <h3 className="mt-7 text-xl font-bold">For your agent</h3>
      <Command command={AGENT_COMMAND} className="mt-3 w-full" />
      <p className={TEXT}>
        Adds Dittosaur to Claude Code. Any other agent that speaks MCP can start the same server
        with <code className="font-mono text-sm">npx -y dittosaur mcp</code>.
      </p>
      <Command command={NOTE_COMMAND} className="mt-4 w-full" />
      <p className={TEXT}>
        Adds a note to the project that tells agents to check before they add an icon.{" "}
        <a href={README} className={LINK}>
          Read the documentation
        </a>
      </p>
    </Section>
  );
}
