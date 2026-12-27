import { cn } from "@/lib/cn";
import type { Item } from "@/lib/search/stock";
import { copiesOf } from "@/lib/search/views";
import { pickHeadline, similarText } from "@/lib/search/wording";
import { Act } from "../tidy/parts";
import type { SceneProps } from "./Answer";
import { FileHead, FileMore } from "./FileCard";
import { ItemThumb } from "./Thumb";

type Props = SceneProps & { item: Item };

export function Details({ item, ...props }: Props) {
  const { scene, stock, project, onOpen } = props;
  const { view, laid } = scene;
  const { similar } = laid;
  const copies = copiesOf(item, stock).length;
  const isNear = view.type === "pick" && view.near !== null;
  const link = similar ? similarText(copies, similar, item.kind) : "Show similar";
  const alone = similar && !link && pickHeadline(copies, similar, isNear, item.kind, project);
  return (
    <div className="min-h-0 overflow-auto [scrollbar-color:var(--color-border)_transparent] [scrollbar-width:thin]">
      {item.kind === "picture" ? (
        <div className="h-34 border-b border-border bg-surface p-3 phone:h-44">
          <ItemThumb item={item} className="size-full" />
        </div>
      ) : null}
      <div className="flex gap-4 px-4 pt-4 phone:px-5 phone:pt-5">
        {item.kind === "icon" ? (
          <span className="grid size-20 flex-none place-items-center bg-surface inset-ring inset-ring-border">
            <ItemThumb item={item} className="size-13" />
          </span>
        ) : null}
        <div
          className={cn(
            "min-w-0 flex-1",
            item.kind === "icon" && "pr-7 group-data-back/beside:pr-18",
          )}
        >
          <FileHead {...props} item={item} />
        </div>
      </div>
      {link ? (
        <div className="sticky bottom-0 z-1 mt-2 bg-sunken px-4 pt-2 phone:px-5">
          <Act main onClick={() => onOpen(item)}>
            {link}
          </Act>
        </div>
      ) : null}
      <div className="px-4 pt-4 pb-5 phone:px-5">
        {alone ? (
          <p className="mb-3 text-sm text-pretty text-text-3">
            <b className="text-text">{alone.title}.</b> {alone.note}
          </p>
        ) : null}
        <FileMore {...props} item={item} />
      </div>
    </div>
  );
}
