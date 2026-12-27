import { cn } from "@/lib/cn";

const CHOICES = [
  { isBeside: false, name: "Sidebar" },
  { isBeside: true, name: "Popover" },
];

type Props = { isBeside: boolean; onSwitch: (isBeside: boolean) => void };

export function LayoutSwitch({ isBeside, onSwitch }: Props) {
  return (
    <span className="flex items-center self-center bg-sunken p-0.5 inset-ring inset-ring-border phone:mr-1">
      {CHOICES.map((choice) => (
        <button
          key={choice.name}
          type="button"
          aria-pressed={choice.isBeside === isBeside}
          onClick={() => onSwitch(choice.isBeside)}
          className={cn(
            "min-h-6 cursor-pointer px-1 pb-0.5 text-xs font-semibold text-text-3 hover:text-text phone:px-2.5",
            choice.isBeside === isBeside && "bg-accent text-on-accent hover:text-on-accent",
          )}
        >
          {choice.name}
        </button>
      ))}
    </span>
  );
}
