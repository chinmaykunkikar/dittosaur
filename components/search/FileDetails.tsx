import { cn } from "@/lib/cn";
import { useSimilar } from "@/lib/queries/stock";
import type { Item } from "@/lib/search/stock";
import { copiesOf, similarTo } from "@/lib/search/views";
import { pickHeadline, similarText } from "@/lib/search/wording";
import { Act } from "../tidy/parts";
import { Portrait, type SceneProps } from "./Answer";
import { FileHead, FileMore } from "./FileCard";
import { ItemThumb } from "./Thumb";

type Props = SceneProps & { item: Item };

export function FileDetails({ item, ...props }: Props) {
  const { stock, project, isSheet, onOpen } = props;
  const { data: near, isPending } = useSimilar(item.id);
  const similar = similarTo(item, near ?? [], stock);
  const copies = copiesOf(item, stock).length;
  const link = similarText(copies, similar, item.kind) ?? (isPending ? "Show similar" : null);
  const alone = link ? null : pickHeadline(copies, similar, near !== undefined, item.kind, project);
  return (
    <div className="min-h-0 overflow-auto [scrollbar-color:var(--color-border)_transparent] [scrollbar-width:thin]">
      {isSheet ? null : <Portrait item={item} />}
      {isSheet && item.kind === "picture" ? (
        <div className="h-34 border-b border-border bg-surface p-3">
          <ItemThumb item={item} className="size-full" />
        </div>
      ) : null}
      <div className="flex gap-4 px-4 pt-4 phone:px-6 phone:pt-4.5">
        {isSheet && item.kind === "icon" ? (
          <span className="grid size-20 flex-none place-items-center bg-surface inset-ring inset-ring-border">
            <ItemThumb item={item} className="size-13" />
          </span>
        ) : null}
        <div
          className={cn(
            "min-w-0 flex-1",
            isSheet && item.kind === "icon" && "pr-7 group-data-back/sheet:pr-18",
          )}
        >
          <FileHead {...props} item={item} />
        </div>
      </div>
      {link ? (
        <div className="sticky bottom-0 z-1 mt-2 bg-sunken px-4 pt-2 phone:px-6 phone:pb-1">
          <Act main onClick={() => onOpen(item)} className={cn(isPending && "invisible")}>
            {link}
          </Act>
        </div>
      ) : null}
      <div className="px-4 pt-4 pb-5 phone:px-6 phone:pb-6">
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
