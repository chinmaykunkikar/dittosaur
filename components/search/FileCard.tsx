"use client";

import type { UsageRow } from "@/lib/db/queries/stock";
import { useUsages } from "@/lib/queries/stock";
import type { Item } from "@/lib/search/stock";
import { copiesOf } from "@/lib/search/views";
import { maybeText, plural } from "@/lib/search/wording";
import { type Status, statusOf } from "@/lib/tidy/status";
import { formatBytes } from "@/lib/time";
import { TextLink } from "../tidy/parts";
import { CopyButton, CopyLink, LongPath } from "./CopyPath";
import type { PanelProps } from "./Panel";

const SHOWN = 8;
const WAITING = { note: "Waiting for your agent. ", link: "Change it" };
const OPEN = { note: "", link: "Choose which copy stays" };
const TIDY_TEXT: Record<Status, { note: string; link: string }> = {
  open: OPEN,
  done: OPEN,
  waiting: WAITING,
  left: WAITING,
  separate: { note: "Separate on purpose. ", link: "Change it" },
};

type Props = Pick<PanelProps, "stock" | "sets" | "copied" | "onCopyText" | "onOpen" | "onTidy"> & {
  item: Item;
  opened: boolean;
};

export function FileCard(props: Props) {
  const { item, opened, stock, sets, copied, onCopyText, onOpen, onTidy } = props;
  const copying = { copied, onCopyText };
  const set = copiesOf(item, stock).length > 0 && sets?.find(({ hash }) => hash === item.hash);
  return (
    <>
      <div className="px-5 pt-3.5 phone:px-6 phone:pt-4.5">
        <h3 className="text-xl font-bold wrap-anywhere">{item.name}</h3>
        <LongPath path={item.written} className="mt-1.5 text-2xs text-text-3" />
        {item.kind === "picture" && item.width && item.height ? (
          <p className="mt-1.5 text-sm text-text-3 tabular-nums">
            {item.width} × {item.height}, {formatBytes(item.size)}
          </p>
        ) : null}
      </div>
      <div className="sticky bottom-0 z-1 flex gap-1.5 bg-sunken px-5 py-3 phone:px-6 phone:pt-3.5">
        <CopyButton path={item.written} {...copying} />
        {opened ? null : (
          <button
            type="button"
            onClick={() => onOpen(item)}
            className="cursor-pointer bg-sunken-2 px-3.5 pt-2 pb-2.5 text-base font-bold press hover:bg-border"
          >
            Show similar
          </button>
        )}
      </div>
      <div className="flex flex-col items-start gap-3 px-5 pt-1 pb-5 phone:px-6 phone:pb-6">
        <Uses item={item} {...copying} />
        {item.written !== item.path ? (
          <div className="w-full min-w-0">
            <h3 className="text-base font-bold">Where the file is</h3>
            <LongPath path={item.path} className="mt-1 text-2xs" />
            <CopyLink path={item.path} {...copying} />
          </div>
        ) : null}
        {set ? (
          <p className="text-sm text-text-3">
            {TIDY_TEXT[statusOf(set)].note}
            <TextLink onClick={() => onTidy({ hash: set.hash })}>
              {TIDY_TEXT[statusOf(set)].link}
            </TextLink>
          </p>
        ) : null}
      </div>
    </>
  );
}

type UsesProps = Pick<Props, "copied" | "onCopyText"> & { item: Item };

function Uses({ item, ...copying }: UsesProps) {
  const usages = useUsages(item.id, item.isCounted);
  if (!item.isCounted) {
    return (
      <p className="text-sm text-pretty text-text-3">
        Still reading the code. Where it’s used shows up here in a moment.
      </p>
    );
  }
  if (item.uses + item.maybe === 0) {
    return (
      <div>
        <h3 className="text-base font-bold">No reference found</h3>
        <p className="mt-1 text-sm text-pretty text-text-3">
          No line in the code leads to this image. It could still be loaded some other way.
        </p>
      </div>
    );
  }
  return (
    <>
      {item.uses > 0 ? (
        <Places
          title={`Used in ${plural(item.uses, "place")}`}
          rows={usages.data?.filter(({ sure }) => sure)}
          {...copying}
        />
      ) : null}
      {item.maybe > 0 ? (
        <Places
          title={maybeText(item)}
          note={openNote(item, usages.data)}
          rows={usages.data?.filter(({ sure }) => !sure)}
          {...copying}
        />
      ) : null}
    </>
  );
}

function openNote({ title }: Item, rows: UsageRow[] = []): string {
  const isNamed = rows.some(({ sure, text }) => !sure && text.includes(title));
  return isNamed
    ? "The code names this file there, but the path doesn’t lead to one exact image."
    : "The code puts a path into this folder together there, so it may load this file.";
}

type PlacesProps = Pick<Props, "copied" | "onCopyText"> & {
  title: string;
  note?: string;
  rows: UsageRow[] | undefined;
};

function Places({ title, note, rows = [], copied, onCopyText }: PlacesProps) {
  const more = rows.length - SHOWN;
  return (
    <div className="w-full min-w-0">
      <h3 className="text-base font-bold">{title}</h3>
      {note ? <p className="mt-1 text-sm text-pretty text-text-3">{note}</p> : null}
      <ul className="-mx-2 mt-1">
        {rows.slice(0, SHOWN).map(({ path, line, text }) => {
          const place = `${path}:${line}`;
          return (
            <li key={place}>
              <button
                type="button"
                title={`Copy ${place}`}
                onClick={() => onCopyText(place)}
                className="group block w-full cursor-pointer px-2 py-1.5 text-left hover:bg-sunken-2"
              >
                <span className="flex items-baseline gap-3 text-sm font-semibold">
                  <span className="truncate">{shortPlace(place)}</span>
                  <span className="ml-auto flex-none text-xs font-medium text-text-3 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100">
                    {copied?.text === place ? copied.done : "Copy"}
                  </span>
                </span>
                <code className="block truncate font-mono text-2xs text-text-3">{text}</code>
              </button>
            </li>
          );
        })}
        {more > 0 ? (
          <li className="px-2 pt-1 text-sm">and {more.toLocaleString("en")} more</li>
        ) : null}
      </ul>
    </div>
  );
}

const shortPlace = (place: string) => place.split("/").slice(-2).join("/");
