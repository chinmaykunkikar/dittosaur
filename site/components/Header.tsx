import Link from "next/link";
import { Mark } from "@/components/Mark";
import { Wordmark } from "@/components/Wordmark";
import { Jump } from "./Jump";
import { REPO } from "./links";

const LINK = "px-1 py-2 underline-offset-4 hover:underline";

export function Header() {
  return (
    <header className="gutter wide:lined-on-scroll sticky top-0 z-10 bg-white wide:fixed wide:w-(--text-side)">
      <div className="flex h-(--bar) items-center gap-4 text-md font-semibold whitespace-nowrap phone:gap-6 wide:ml-auto wide:max-w-160 wide:gap-3.5 full:gap-4">
        <Jump to="top" className="mr-auto flex items-center gap-2.5 text-2xl font-bold">
          <Mark className="h-6 w-auto" />
          <span className="-mt-1">
            <Wordmark />
          </span>
        </Jump>
        <Link href="/try/" className={`${LINK} hidden phone:block`}>
          Demo
        </Link>
        <Jump to="agents" className={`${LINK} hidden phone:max-wide:block full:block`}>
          For agents
        </Jump>
        <Jump to="start" className={`${LINK} hidden phone:max-wide:block full:block`}>
          Install
        </Jump>
        <a href={REPO} className={LINK}>
          GitHub
        </a>
      </div>
    </header>
  );
}
