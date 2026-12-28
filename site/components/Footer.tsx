import { Mark } from "@/components/Mark";
import { Wordmark } from "@/components/Wordmark";
import { GHOST, ISSUES, NPM, README, REPO } from "./links";

const LINKS = [
  { name: "Documentation", href: README },
  { name: "Source", href: REPO },
  { name: "Report a problem", href: ISSUES },
  { name: "npm", href: NPM },
];

const LINK = "underline underline-offset-3 hover:decoration-2";

const DAY = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });

export function Footer({ commit, date }: { commit: string; date: string }) {
  return (
    <footer className="gutter relative z-3 grid gap-x-12 gap-y-8 border-t border-border bg-white py-10 text-sm wide:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
      <p className="flex items-center gap-2.5 self-start text-xl font-bold">
        <Mark className="h-5 w-auto" />
        <span className="-mt-0.5">
          <Wordmark />
        </span>
      </p>
      <div>
        <ul className="flex flex-wrap gap-x-7 gap-y-2 text-md font-semibold">
          {LINKS.map(({ name, href }) => (
            <li key={name}>
              <a href={href} className="py-1 underline-offset-4 hover:underline">
                {name}
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-6 max-w-[75ch] text-text-3 text-pretty">
          The icons on this page are from{" "}
          <a href={`${GHOST}/tree/${commit}`} className={LINK}>
            Ghost
          </a>
          , an app that isn’t connected with Dittosaur, as it was on {DAY.format(new Date(date))}.
          They are used under its{" "}
          <a href="/demo/LICENSE" className={LINK}>
            MIT licence
          </a>
          . The ones you can pick are from{" "}
          <a href="https://lucide.dev" className={LINK}>
            Lucide
          </a>
          , under the{" "}
          <a href="https://lucide.dev/license" className={LINK}>
            ISC licence
          </a>
          .
        </p>
      </div>
    </footer>
  );
}
