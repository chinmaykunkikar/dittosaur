import type { Kind } from "@/lib/match/kind";
import { useSimilar } from "@/lib/queries/stock";
import type { Item, Stock } from "@/lib/search/stock";
import { copiesOf, twinOf } from "@/lib/search/views";
import { plural, usesText } from "@/lib/search/wording";
import { sinceText } from "@/lib/time";
import { TextLink } from "../tidy/parts";
import { ItemThumb } from "./Thumb";

const SHOWN = 3;

export type NewImagesProps = {
  stock: Stock;
  kind: Kind;
  since: number;
  newElsewhere: number;
  onLook: (item: Item) => void;
  onCompare: (item: Item, twin: Item) => void;
  onShowNew: () => void;
  onShowKind: (kind: Kind) => void;
};

export function NewImages(props: NewImagesProps) {
  const { stock, kind, since, newElsewhere, onShowNew, onShowKind } = props;
  const { fresh } = stock;
  const other = kind === "icon" ? "picture" : "icon";
  const when = sinceText(since, Date.now());
  const elsewhere = plural(newElsewhere, `new ${other}`);
  if (fresh.length + newElsewhere === 0) return null;
  if (fresh.length === 0) {
    return (
      <TextLink
        onClick={() => onShowKind(other)}
        className="mt-8 animate-appear self-start text-base low:mt-5"
      >
        {elsewhere} {when}
      </TextLink>
    );
  }
  return (
    <section aria-labelledby="new-images" className="mt-8 flex-none animate-appear low:mt-5">
      <h2 id="new-images" className="flex items-baseline gap-3 pb-2.5 text-xl font-bold">
        New {when}
        <span className="ml-auto text-sm font-medium text-text-3 tabular-nums">
          {plural(fresh.length, kind)}
        </span>
      </h2>
      <ul className="border-b border-border">
        {fresh.slice(0, SHOWN).map((item) => (
          <NewImage key={item.id} {...props} item={item} />
        ))}
      </ul>
      <p className="flex flex-wrap gap-x-5 gap-y-2 pt-3 text-sm empty:hidden">
        {fresh.length > SHOWN ? (
          <TextLink onClick={onShowNew}>Show all {fresh.length.toLocaleString("en")}</TextLink>
        ) : null}
        {newElsewhere > 0 ? (
          <TextLink onClick={() => onShowKind(other)}>{elsewhere}</TextLink>
        ) : null}
      </p>
    </section>
  );
}

function twinName(item: Item, twin: Item): string {
  return twin.name === item.name ? [...twin.folders.slice(-1), twin.name].join("/") : twin.name;
}

function NewImage({ item, stock, onLook, onCompare }: NewImagesProps & { item: Item }) {
  const { data: near = [], isPending } = useSimilar(item.id);
  const twin = isPending ? null : twinOf(item, near, stock);
  const isCopy = copiesOf(item, stock).length > 0;
  const isAlike = twin !== null && !isCopy;
  let note = isPending ? "\u00a0" : usesText(item);
  if (twin) note = `${isCopy ? "Exact copy of" : "Looks like"} ${twinName(item, twin)}`;
  return (
    <li className="border-t border-border">
      <button
        type="button"
        title={item.path}
        onClick={() => (isAlike ? onCompare(item, twin) : onLook(item))}
        className="group grid w-full cursor-pointer grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-3 py-2 text-left"
      >
        <span className="grid size-11 place-items-center bg-surface inset-ring inset-ring-border">
          <ItemThumb item={item} className="size-7" />
        </span>
        <span className="min-w-0 leading-tight">
          <strong className="block truncate font-bold">{item.name}</strong>
          <span className="block truncate text-xs text-text-3 first-letter:uppercase">{note}</span>
        </span>
        <span className="text-sm font-bold underline decoration-border-2 decoration-2 underline-offset-4 group-hover:decoration-accent">
          {isAlike ? "Compare" : "Look"}
        </span>
      </button>
    </li>
  );
}
