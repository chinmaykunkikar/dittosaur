"use client";

import {
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ProjectMenu } from "@/components/search/ProjectMenu";
import { Wordmark } from "@/components/Wordmark";
import { cn } from "@/lib/cn";
import { holdsColour, valueIn } from "@/lib/colour/ask";
import { openBook } from "@/lib/colour/book";
import type { Palette } from "@/lib/colour/palette";
import { useColourKeys } from "@/lib/colour/useColourKeys";
import { type Colours, useColours } from "@/lib/colour/useColours";
import type { Source } from "@/lib/db/schema";
import { usePastedText } from "@/lib/search/usePastedText";
import { plural } from "@/lib/search/wording";
import { useExplorerStore } from "@/lib/store";
import type { Stop } from "@/lib/tidy/round";
import type { CopySet } from "@/lib/tidy/status";
import { drawColours } from "@/lib/wall/colours";
import { downloadPicture } from "@/lib/wall/download";
import { type countTabs, KindTabs, type Tab } from "../search/KindTabs";
import { Key } from "../search/Matches";
import { SearchField } from "../search/SearchField";
import { ColourCard } from "./ColourCard";
import { ColourList } from "./ColourList";
import { ColourWall } from "./ColourWall";
import { AnswerCard, Merged, MissingCard, Words } from "./Found";
import { Home } from "./Home";
import { PANEL, SLIDES_IN, WITH_PANEL } from "./layout";
import { Pair } from "./parts";

export type Asked = { text: string; hungAt: number | null };

type Props = {
  source: Source;
  palette: Palette;
  asked: Asked;
  tabs: ReturnType<typeof countTabs>;
  sets: CopySet[] | undefined;
  onShow: (tab: Tab) => void;
  onTidy: (stop: Stop) => void;
};

const buttonsIn = (panel: HTMLElement | null) => [
  ...(panel?.querySelectorAll<HTMLElement>("button") ?? []),
];

const SEEN_MS = 300;
const WAY = "flex cursor-pointer items-center px-5 hover:bg-sunken phone:px-6";

function useArrival(sourceId: number, { text, hungAt }: Asked) {
  const unveil = useExplorerStore((s) => s.unveil);
  const [arrival] = useState(() => {
    const isFirstLook = !useExplorerStore.getState().unveiled.includes(sourceId);
    const at = performance.now();
    const hasHung = hungAt !== null && at - hungAt > SEEN_MS;
    return hasHung || (isFirstLook && text === "") ? { at, hungAt } : null;
  });
  useEffect(() => {
    if (arrival) unveil(sourceId);
  }, [arrival, unveil, sourceId]);
  return arrival;
}

export function ColourScreen({ source, palette, asked, tabs, sets, onShow, onTidy }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLElement>(null);
  const [spoken, setSpoken] = useState("");
  const book = useMemo(() => openBook(palette), [palette]);
  const leftAt = useCallback(
    () => ({
      scroll: panel.current?.querySelector("[data-body]")?.scrollTop ?? 0,
      button: buttonsIn(panel.current).indexOf(document.activeElement as HTMLElement),
    }),
    [],
  );
  const project = source.label;
  const arrival = useArrival(source.id, asked);
  const colours = useColours({ book, project, asked: asked.text, leftAt, say: setSpoken });
  const { trail, top, lit, merges, type, back } = colours;
  const { view, text, left } = top;
  const screen = `${trail.length} ${JSON.stringify(view)}`;
  const standing = book.colours.filter(({ hex }) => !merges.has(hex));
  const value = view.type === "answer" ? valueIn(text) : null;

  const goHome = () => {
    type("");
    field.current?.focus();
  };

  useColourKeys({ root, field, onHome: goHome });
  usePastedText((pasted, inField) => {
    if (inField && !holdsColour(pasted)) return false;
    type(pasted);
    field.current?.focus();
    return true;
  });

  // biome-ignore lint/correctness/useExhaustiveDependencies: focus and scroll move once, when a new screen opens
  useLayoutEffect(() => {
    const heading = panel.current?.querySelector("h1");
    const body = panel.current?.querySelector("[data-body]");
    if (body) body.scrollTop = left.scroll;
    if (view.type !== "home" || trail.length > 1) setSpoken(heading?.textContent ?? "");
    if (document.activeElement?.matches("input, canvas")) return;
    const target = buttonsIn(panel.current)[left.button] ?? heading;
    target?.focus({ preventScroll: true });
  }, [screen]);

  const save = async () => {
    const blob = await drawColours(standing, project);
    if (!blob) return;
    downloadPicture(blob, `${project}-colours.png`);
    setSpoken("Picture saved");
  };

  return (
    <div
      ref={root}
      data-colours
      className="absolute inset-0 z-10 grid grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)] phone:grid-cols-[minmax(0,1fr)_auto] wide:grid-rows-[4rem_minmax(0,1fr)]"
    >
      <header className="flex flex-wrap border-b border-border bg-surface wide:flex-nowrap wide:items-stretch wide:pr-2">
        <ProjectMenu
          source={source}
          summary={plural(standing.length, "colour")}
          sets={sets}
          hasTour={tabs.some(({ tab, count }) => tab === "icon" && Boolean(count))}
          onTidy={onTidy}
        />
        <SearchField
          field={field}
          value={text}
          onType={type}
          placeholder="Paste a colour, or type a name like danger or white"
          label="Paste a colour, or type part of its name"
          count={view.type === "words" ? lit?.size : undefined}
          total={standing.length}
        >
          {value ? <Pair small hexes={[value.hex]} /> : null}
        </SearchField>
      </header>
      <p className="hidden items-center border-b border-l border-border bg-surface px-6 pb-1 text-2xl font-bold phone:flex">
        <Wordmark />
      </p>
      <main className="flex min-h-0 min-w-0 flex-col phone:col-span-2">
        <KindTabs
          counts={tabs.map((tab) =>
            tab.tab === "colour" ? { ...tab, count: standing.length } : tab,
          )}
          shown="colour"
          onShow={onShow}
        >
          <button
            type="button"
            onClick={save}
            className="hidden cursor-pointer px-2.5 text-sm font-semibold hover:underline hover:underline-offset-3 focus-visible:outline-2 focus-visible:-outline-offset-3 focus-visible:outline-accent phone:block"
          >
            Save as a picture
          </button>
        </KindTabs>
        <div className={WITH_PANEL}>
          <div className="relative min-h-0 overflow-hidden">
            <ColourWall colours={colours} arrival={arrival} say={setSpoken} />
          </div>
          <aside className={cn(PANEL, "flex flex-col", arrival?.hungAt === null && SLIDES_IN)}>
            {trail.length > 1 ? (
              <div className="flex h-11 flex-none border-b border-border bg-surface text-sm font-semibold">
                {trail.length > 2 ? (
                  <button type="button" onClick={back} className={WAY}>
                    Back
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={goHome}
                  className={cn(WAY, "flex-1 justify-between")}
                >
                  All colours
                  <Key>esc</Key>
                </button>
              </div>
            ) : null}
            <section
              key={screen}
              ref={panel}
              aria-label="Details"
              className="flex min-h-0 flex-1 flex-col"
            >
              <Details colours={colours} />
            </section>
          </aside>
        </div>
      </main>
      <p role="status" className="sr-only">
        {spoken}
      </p>
    </div>
  );
}

function Details({ colours }: { colours: Colours }): ReactNode {
  const { book, top } = colours;
  const { view } = top;
  switch (view.type) {
    case "home":
      return <Home colours={colours} />;
    case "list":
      return <ColourList colours={colours} list={view.of} />;
    case "answer":
      return <AnswerCard colours={colours} hex={view.hex} alpha={view.alpha} />;
    case "words":
      return <Words colours={colours} text={view.text} />;
    case "missing":
      return <MissingCard colours={colours} name={view.name} />;
    case "merged":
      return <Merged colours={colours} />;
    case "colour": {
      const colour = book.byHex.get(view.hex);
      return colour ? <ColourCard colours={colours} colour={colour} /> : null;
    }
  }
}
