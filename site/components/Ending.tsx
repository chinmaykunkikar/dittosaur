import Link from "next/link";
import { Command } from "./Command";
import { COMMAND, REPO } from "./links";
import { Section, Stress } from "./Section";

const LINK = "underline decoration-2 underline-offset-6";

export function Ending() {
  return (
    <Section scene="dinosaur" labelledBy="ending">
      <h2 id="ending" className="text-opening font-bold text-balance">
        <Stress>Check</Stress> before you add.
      </h2>
      <Command
        command={COMMAND}
        className="mt-6 w-full [&_code]:text-xl phone:[&_code]:text-2xl wide:mt-8"
      />
      <div className="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-lead font-semibold">
        <Link href="/try/" className={LINK}>
          Open the full demo
        </Link>
        <a href={REPO} className={LINK}>
          Read the source
        </a>
      </div>
    </Section>
  );
}
