import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { SceneName } from "@/site/stage/scenes";

type Props = {
  scene?: SceneName;
  id?: string;
  labelledBy: string;
  className?: string;
  children: ReactNode;
};

export function Section({ scene, id, labelledBy, className, children }: Props) {
  return (
    <section
      id={id}
      data-scene={scene}
      aria-labelledby={labelledBy}
      className={cn(
        "gutter flex min-h-[calc(100svh-var(--covered))] flex-col py-9 phone:py-12 wide:justify-center wide:py-14",
        className,
      )}
    >
      <div className="w-full max-w-160 wide:ml-auto">{children}</div>
    </section>
  );
}

export function Title({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2 id={id} className="text-title font-bold text-balance">
      {children}
    </h2>
  );
}

export function Stress({ yours, children }: { yours?: boolean; children: ReactNode }) {
  return <em className={cn("not-italic", yours ? "text-yours" : "text-theirs")}>{children}</em>;
}

export function Twice({ children }: { children: ReactNode }) {
  return <em className="printed-twice not-italic">{children}</em>;
}

export function Lead({ children }: { children: ReactNode }) {
  return <p className="mt-3.5 max-w-[46ch] text-lead text-pretty wide:mt-5">{children}</p>;
}
