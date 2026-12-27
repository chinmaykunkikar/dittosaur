import Link from "next/link";
import { BODY, Dinosaur, FRAME, LEGS } from "@/components/Mark";
import { Command } from "./Command";
import { COMMAND, REPO } from "./links";

const LINK = "underline decoration-2 underline-offset-6";

export function Ending() {
  return (
    <section aria-labelledby="ending" className="overflow-x-clip pt-10 pb-20 wide:pb-32">
      <div className="gutter assembles isolate mx-auto grid max-w-page gap-y-10 full:grid-cols-[5fr_8fr] full:grid-rows-[1fr_auto] full:gap-x-16">
        <h2 id="ending" className="z-10 text-display font-bold text-balance">
          Check before you add.
        </h2>
        <Meeting />
        <div className="z-10 flex flex-wrap gap-x-10 gap-y-3 text-lead font-semibold full:col-start-1 full:row-start-2">
          <Link href="/try/" className={LINK}>
            Open the full demo
          </Link>
          <a href={REPO} className={LINK}>
            Read the source
          </a>
        </div>
      </div>
    </section>
  );
}

function Meeting() {
  return (
    <div className="relative grid max-w-180 full:col-start-2 full:row-span-2 full:row-start-1 full:max-w-none">
      <svg
        viewBox={FRAME}
        aria-hidden="true"
        className="col-start-1 row-start-1 from-left mix-blend-multiply"
      >
        <Dinosaur className="fill-yours" mirrored />
      </svg>
      <svg
        viewBox={FRAME}
        aria-hidden="true"
        className="col-start-1 row-start-1 from-right mix-blend-multiply"
      >
        <Dinosaur className="fill-theirs" />
      </svg>
      <svg
        viewBox={FRAME}
        aria-hidden="true"
        className="relative col-start-1 row-start-1 stands-up"
      >
        <path className="fill-text" d={LEGS} />
      </svg>
      <svg viewBox={FRAME} aria-hidden="true" className="relative col-start-1 row-start-1 fills-in">
        <path className="fill-text" d={BODY} />
      </svg>
      <div className="fills-in max-phone:mt-6 phone:absolute phone:inset-x-[27%] phone:top-[52%] phone:bottom-[18%] phone:flex phone:items-center">
        <Command
          command={COMMAND}
          className="w-full phone:bg-transparent phone:pl-3 phone:hover:bg-white/10 [&_code]:whitespace-nowrap phone:[&_code]:text-xl full:[&_code]:text-2xl"
        />
      </div>
    </div>
  );
}
