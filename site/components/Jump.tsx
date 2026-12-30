"use client";

import Link from "next/link";
import type { ReactNode } from "react";

type Props = { to: string; className: string; children: ReactNode };

export function Jump({ to, className, children }: Props) {
  const goAgain = () => {
    if (location.hash !== `#${to}`) return;
    (document.getElementById(to) ?? document.body).scrollIntoView();
  };
  return (
    <Link href={`#${to}`} onClick={goAgain} className={className}>
      {children}
    </Link>
  );
}
