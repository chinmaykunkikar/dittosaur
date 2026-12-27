import type { ReactNode } from "react";

export function Loading({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="m-auto animate-[appear_160ms_300ms_both] text-lg">
      {children}
    </p>
  );
}
