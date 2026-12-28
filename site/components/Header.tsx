import Link from "next/link";
import { Mark } from "@/components/Mark";
import { Wordmark } from "@/components/Wordmark";
import { REPO } from "./links";

const LINK = "px-1 py-2 underline-offset-4 hover:underline";

export function Header() {
  return (
    <header className="gutter mx-auto flex h-14 w-full max-w-page items-center gap-4 text-md font-semibold phone:gap-6 wide:h-18">
      <Link href="/" className="mr-auto flex items-center gap-2.5 text-2xl font-bold">
        <Mark className="h-6 w-auto" />
        <span className="-mt-1">
          <Wordmark />
        </span>
      </Link>
      <Link href="/try/" className={`${LINK} hidden phone:block`}>
        Demo
      </Link>
      <a href="#agents" className={`${LINK} hidden phone:block`}>
        For agents
      </a>
      <a href="#start" className={`${LINK} hidden phone:block`}>
        Install
      </a>
      <a href={REPO} className={LINK}>
        GitHub
      </a>
    </header>
  );
}
