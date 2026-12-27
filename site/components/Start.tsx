import { Command } from "./Command";
import { AGENT_COMMAND, COMMAND, NOTE_COMMAND, README } from "./links";

const LINK = "font-semibold underline decoration-2 underline-offset-4 hover:decoration-yours";
const ON_INK = "w-full bg-white/12 hover:bg-white/20";

export function Start() {
  return (
    <section
      id="start"
      aria-labelledby="start-title"
      className="bg-text text-white driven:scroll-mt-20"
    >
      <div className="gutter mx-auto max-w-page py-20 wide:py-28 driven:pt-6">
        <h2 id="start-title" className="text-title font-bold text-balance">
          Run it in your project folder.
        </h2>
        <div className="mt-12 grid gap-x-12 gap-y-14 wide:mt-16 wide:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
          <div>
            <h3 className="text-xl font-bold">For you</h3>
            <Command command={COMMAND} className={`${ON_INK} mt-5 text-xl [&_code]:text-2xl`} />
            <p className="mt-5 max-w-[52ch] text-md text-pretty text-white/85">
              It reads the project and opens the page in your browser. Paste an icon, or start
              typing. Run it in a second project and that one is added too.
            </p>
            <p className="mt-3 max-w-[52ch] text-md text-pretty text-white/85">
              You need{" "}
              <a href="https://nodejs.org" className={LINK}>
                Node 24
              </a>{" "}
              or newer, on macOS, Linux or Windows. Nothing else to install, and no account.
            </p>
          </div>
          <div>
            <h3 className="text-xl font-bold">For your agent</h3>
            <Command command={AGENT_COMMAND} className={`${ON_INK} mt-5`} />
            <p className="mt-3 max-w-[52ch] text-md text-pretty text-white/85">
              Adds Dittosaur to Claude Code. Any other agent that speaks MCP can start the same
              server with <code className="font-mono text-sm">npx -y dittosaur mcp</code>.
            </p>
            <Command command={NOTE_COMMAND} className={`${ON_INK} mt-6`} />
            <p className="mt-3 max-w-[52ch] text-md text-pretty text-white/85">
              Adds a note to the project that tells agents to check before they add an icon.
            </p>
          </div>
        </div>
        <p className="mt-14 text-md">
          <a href={README} className={LINK}>
            Read the documentation
          </a>
        </p>
      </div>
    </section>
  );
}
