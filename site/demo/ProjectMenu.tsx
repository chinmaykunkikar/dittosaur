import Link from "next/link";
import type { Source } from "@/lib/db/schema";

export function ProjectMenu({ source, summary }: { source: Source; summary: string }) {
  return (
    <Link
      href="/"
      className="order-1 flex h-14 min-w-0 flex-1 flex-col justify-center pr-4 pl-5 leading-tight hover:bg-sunken focus-visible:outline-2 focus-visible:-outline-offset-3 focus-visible:outline-accent wide:h-auto wide:max-w-60 wide:flex-none"
    >
      <strong className="block truncate text-xl font-bold">{source.label}</strong>
      <span className="block truncate text-xs tabular-nums">{summary}</span>
    </Link>
  );
}
