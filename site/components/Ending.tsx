import Link from "next/link";
import { Command } from "./Command";
import { COMMAND, REPO } from "./links";

export function Ending() {
  return (
    <section aria-labelledby="ending" className="overflow-x-clip pb-20 wide:pb-32">
      <div className="gutter assembles isolate mx-auto grid max-w-page grid-cols-[1fr_9fr_1fr] grid-rows-[auto_auto_auto] wide:grid-cols-[3fr_5fr_4fr]">
        <div className="col-span-2 col-start-1 row-span-2 row-start-1 from-left bg-yours mix-blend-multiply" />
        <div className="col-span-2 col-start-2 row-span-2 row-start-2 from-right bg-theirs mix-blend-multiply" />
        <h2
          id="ending"
          className="z-10 col-span-2 col-start-1 row-start-1 from-left px-6 pt-10 pb-12 text-display font-bold text-balance phone:px-10 wide:pt-14 wide:pb-20"
        >
          Check before you add.
        </h2>
        <div className="z-10 col-start-2 row-start-2 flex items-center comes-last py-8 wide:py-16">
          <Command
            command={COMMAND}
            className="w-full bg-transparent px-5 hover:bg-white/10 phone:px-10 [&_code]:whitespace-nowrap phone:[&_code]:text-3xl"
          />
        </div>
        <div className="z-10 col-span-2 col-start-2 row-start-3 from-right flex flex-wrap gap-x-10 gap-y-3 px-5 pt-10 pb-10 text-lead font-semibold text-white phone:px-10 wide:pt-16 wide:pb-14">
          <Link href="/try/" className="underline decoration-2 underline-offset-6">
            Open the full demo
          </Link>
          <a href={REPO} className="underline decoration-2 underline-offset-6">
            Read the source
          </a>
        </div>
      </div>
    </section>
  );
}
