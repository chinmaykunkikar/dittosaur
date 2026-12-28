import Link from "next/link";
import { Mark } from "@/components/Mark";
import { Wordmark } from "@/components/Wordmark";
import { REPO } from "./links";

const LINK = "px-1 py-2 underline-offset-4 hover:underline";

export function Header() {
  return (
    <header className="gutter snap-start wide:absolute wide:inset-x-0 wide:top-0 wide:z-1 wide:w-(--text-side) wide:snap-align-none">
      <div className="flex h-12 items-center gap-4 text-md font-semibold whitespace-nowrap phone:h-14 phone:gap-6 wide:ml-auto wide:h-18 wide:max-w-160 wide:gap-3.5 full:gap-4">
        <Link href="/" className="mr-auto flex items-center gap-2.5 text-2xl font-bold">
          <Mark className="h-6 w-auto" />
          <span className="-mt-1">
            <Wordmark />
          </span>
        </Link>
        <Link href="/try/" className={`${LINK} hidden phone:block`}>
          Demo
        </Link>
        <a href="#agents" className={`${LINK} hidden phone:max-wide:block full:block`}>
          For agents
        </a>
        <a href="#start" className={`${LINK} hidden phone:max-wide:block full:block`}>
          Install
        </a>
        <a href={REPO} className={LINK}>
          GitHub
        </a>
      </div>
    </header>
  );
}
