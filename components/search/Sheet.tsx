import type { ReactNode } from "react";
import { X } from "@/components/icons";
import { cn } from "@/lib/cn";

type Props = {
  label: string;
  leaving: boolean;
  onClose: () => void;
  onBack: (() => void) | null;
  children: ReactNode;
};

export function Sheet({ label, leaving, onClose, onBack, children }: Props) {
  return (
    <aside
      id="details"
      aria-label={label}
      inert={leaving}
      data-back={onBack ? true : undefined}
      className={cn(
        "group/sheet fixed inset-x-0 bottom-0 z-20 flex max-h-[52dvh] animate-rise flex-col border-t border-border-2 bg-sunken shadow-drawer [&_h1]:pr-9 [&_h2]:pr-9",
        leaving && "pointer-events-none animate-leave",
      )}
    >
      {children}
      <div className="absolute top-1.5 right-1.5 z-2 flex items-center">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="h-8 cursor-pointer bg-sunken px-2 pb-0.5 text-sm font-semibold press hover:bg-border"
          >
            Back
          </button>
        ) : null}
        <button
          type="button"
          aria-label="Close"
          title="Close (Esc)"
          onClick={onClose}
          className="grid size-8 cursor-pointer place-items-center bg-sunken press hover:bg-border"
        >
          <X size={18} strokeWidth={2.25} aria-hidden />
        </button>
      </div>
    </aside>
  );
}
