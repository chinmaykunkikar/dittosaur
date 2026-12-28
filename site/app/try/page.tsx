import type { Metadata } from "next";
import Link from "next/link";
import Providers from "@/app/providers";
import { Mark } from "@/components/Mark";
import { sharing } from "@/site/app/sharing";
import { Command } from "@/site/components/Command";
import { COMMAND, GHOST } from "@/site/components/links";
import { Demo } from "@/site/demo/Demo";
import { ShowAround } from "@/site/demo/ShowAround";

export const metadata: Metadata = {
  title: "Demo",
  ...sharing(
    "Try Dittosaur in your browser",
    "Paste an icon and see whether Ghost, an open source blogging app, already has it. Nothing to install, and what you paste stays in your browser.",
    "/try/",
  ),
};

export default function TryPage() {
  return (
    <Providers>
      <div className="flex h-dvh flex-col">
        <aside
          aria-label="About this demo"
          className="flex flex-none items-center gap-x-6 bg-text pl-4 text-sm text-white phone:pl-5"
        >
          <Link
            href="/"
            className="flex flex-none items-center gap-2.5 py-3 font-semibold underline-offset-4 hover:underline"
          >
            <span className="bg-white p-1">
              <Mark className="h-4 w-auto" />
            </span>
            What is Dittosaur?
          </Link>
          <p className="hidden min-w-0 flex-1 truncate wide:block">
            Dittosaur on{" "}
            <a href={GHOST} className="underline underline-offset-3">
              Ghost
            </a>
            , an open source blogging app. What you paste stays in your browser.
          </p>
          <ShowAround />
          <Command
            command={COMMAND}
            compact
            className="max-wide:ml-auto min-h-12 bg-white/12 hover:bg-white/20 max-phone:gap-3 max-phone:pl-4 max-phone:[&_code]:text-sm"
          />
        </aside>
        <Demo />
      </div>
    </Providers>
  );
}
