"use client";

import { type RefObject, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Wordmark } from "@/components/Wordmark";
import { cn } from "@/lib/cn";
import { holdsColour } from "@/lib/colour/ask";
import type { Source } from "@/lib/db/schema";
import { useCopying } from "@/lib/hooks/useCopying";
import { useLingering } from "@/lib/hooks/useLingering";
import { usePalette } from "@/lib/queries/colours";
import { useMeanings, useRefreshStock, useThumbs } from "@/lib/queries/stock";
import { useCarriedMerges, useSets } from "@/lib/queries/tidy";
import { svgPicture } from "@/lib/search/picture";
import { previewUrl } from "@/lib/search/preview";
import type { Item, Stock, Stocks } from "@/lib/search/stock";
import { useKeys } from "@/lib/search/useKeys";
import { usePastedText } from "@/lib/search/usePastedText";
import { usePictureInput } from "@/lib/search/usePictureInput";
import { useSearch } from "@/lib/search/useSearch";
import { matchHeadline, placeText, plural, shortProject, usesText } from "@/lib/search/wording";
import type { Stop } from "@/lib/tidy/round";
import type { Thumbs } from "@/lib/wall/thumbs";
import type { Wall } from "@/lib/wall/wall";
import { ColourScreen } from "../colours/ColourScreen";
import { TextLink } from "../tidy/parts";
import { TidyUp } from "../tidy/TidyUp";
import { Bar } from "./Bar";
import { Checked } from "./Checked";
import type { Spot } from "./flight";
import { IconWall } from "./IconWall";
import { countTabs, KindTabs, type Tab } from "./KindTabs";
import { Matches } from "./Matches";
import { Panel } from "./Panel";
import { ThumbUrls } from "./Thumb";
import { useWave } from "./useWave";

const LEAVING_MS = 120;
const TYPING_PAUSE_MS = 600;

function useThumbUrls(thumbs: Thumbs | undefined): (item: Item) => string {
  const { urlOf, forget } = useMemo(() => {
    const urls = new Map<number, string>();
    return {
      urlOf(item: Item) {
        const blob = thumbs?.blobs.get(item.id);
        if (!blob) return previewUrl(item);
        const url = urls.get(item.id) ?? URL.createObjectURL(blob);
        urls.set(item.id, url);
        return url;
      },
      forget() {
        for (const url of urls.values()) URL.revokeObjectURL(url);
        urls.clear();
      },
    };
  }, [thumbs]);
  useEffect(() => forget, [forget]);
  return urlOf;
}

function originIn(wall: RefObject<Wall | null>, stock: Stock) {
  return (id: number): Spot | null => {
    const item = stock.byId.get(id);
    const grid = document.getElementById("wall")?.getBoundingClientRect();
    if (!item || !grid || !wall.current) return null;
    const { x, y, size } = wall.current.layout;
    return { x: grid.left + (x[item.index] ?? 0), y: grid.top + (y[item.index] ?? 0), size };
  };
}

type Props = { source: Source; stocks: Stocks };

export function SearchScreen({ source, stocks }: Props) {
  const thumbs = useThumbs(source.id);
  const meanings = useMeanings().data;
  const [columns, setColumns] = useState(8);
  const [spoken, setSpoken] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const wall = useRef<Wall | null>(null);
  const project = shortProject(source.label);
  const context = useMemo(
    () => ({ stocks, meanings: meanings ?? [], columns, project }),
    [stocks, meanings, columns, project],
  );
  const search = useSearch(context, source.id);
  const { scene } = search;
  const stock = stocks[scene.kind];
  const urlOf = useThumbUrls(thumbs.data);
  const { copied, copy: copyText } = useCopying(setSpoken);
  const copy = useCallback((item: Item) => copyText(item.written), [copyText]);
  const isCounted = Boolean(source.lastIndexedAt);
  const found = useSets(source.id).data;
  const sets = isCounted ? found : undefined;
  useCarriedMerges(source.id, sets);
  const [tidying, setTidying] = useState<Stop | null>(null);
  const isTidying = tidying !== null && sets !== undefined && thumbs.data !== undefined;
  const [colourAsked, setColourAsked] = useState<string | null>(null);
  const wantsColours = colourAsked !== null && !isTidying;
  const colours = usePalette(source.id, wantsColours);
  const palette = colours.data;
  const isOnColours = wantsColours && !!palette?.colours.length;
  const { shown, leaving } = useLingering(scene.laid.groups ? scene : null, LEAVING_MS);
  const arrival = useWave(wall, thumbs.data, stock.items, source.id);
  const origin = useMemo(() => originIn(wall, stock), [stock]);
  const say = useCallback((item: Item) => setSpoken(`${item.name}, ${usesText(item)}`), []);
  const focusField = () => field.current?.focus();
  const refreshStock = useRefreshStock(source.id);
  const leaveTidyUp = () => {
    setTidying(null);
    refreshStock();
    requestAnimationFrame(focusField);
  };
  const { over, chooseFile } = usePictureInput(!isTidying, (picture) => {
    setColourAsked(null);
    void search.check(picture);
    requestAnimationFrame(focusField);
  });
  usePastedText((text) => {
    const opens = !isTidying && !isOnColours && holdsColour(text);
    if (opens) setColourAsked(text);
    return opens;
  });
  const showTab = (tab: Tab) => {
    if (tab === "colour") {
      setColourAsked("");
      return;
    }
    setColourAsked(null);
    search.showKind(tab);
    setSpoken(plural(stocks[tab].items.length, tab));
    requestAnimationFrame(focusField);
  };
  const { view, chosen } = scene;
  const goHome = () => {
    void search.open({ type: "all" });
    focusField();
  };
  const deselect = () => {
    if (view.type === "pick" && getSelection()?.type !== "Range") goHome();
  };
  const place = view.type === "check" && !chosen ? view.check.match.place : null;
  useKeys({
    field,
    wall,
    stock,
    search,
    copy,
    copyPlace: place ? () => copyText(place.path) : null,
    say,
  });

  const { title, groups } = scene.laid;
  useEffect(() => {
    if (view.type !== "search" || !title) return;
    const next = chosen
      ? `${chosen.name} is chosen. Press Enter to copy its path.`
      : "Nothing is chosen.";
    const timer = setTimeout(() => setSpoken(`${title}. ${next}`), TYPING_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [view, title, chosen]);

  const hasNearest = Boolean(groups?.length);
  useEffect(() => {
    if (view.type !== "check") return;
    const headline = matchHeadline(view.check.match, project, hasNearest).title;
    const suggested = place && placeText(place, true);
    const about = suggested && `${suggested.title}: ${place.path}. ${suggested.note}`;
    const path = chosen ? `${chosen.written}.` : about;
    setSpoken(path ? `${headline}. ${path} Press Enter to copy the path.` : headline);
  }, [view, chosen, place, project, hasNearest]);

  return (
    <ThumbUrls value={urlOf}>
      <div
        inert={isTidying || isOnColours}
        className={cn(
          "grid h-full grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)_auto] phone:grid-cols-[minmax(0,1fr)_21.25rem] phone:grid-rows-[auto_minmax(0,1fr)] wide:grid-cols-[minmax(0,1fr)_22.5rem] wide:grid-rows-[4rem_minmax(0,1fr)] full:grid-cols-[minmax(0,1fr)_25rem]",
          (isTidying || isOnColours) && "isolate",
        )}
      >
        <Bar
          field={field}
          source={source}
          stock={stock}
          images={stocks.icon.items.length + stocks.picture.items.length}
          scene={scene}
          sets={sets}
          onTidy={setTidying}
          onType={search.type}
          onFilter={search.toggleFilter}
        />
        <p className="hidden items-center border-b border-l border-border bg-surface px-6 pb-1 text-2xl font-bold phone:flex">
          <Wordmark />
        </p>
        <main className="flex min-h-0 min-w-0 flex-col bg-surface">
          <KindTabs
            counts={countTabs(stocks, palette?.colours.length, scene.laid.found)}
            shown={wantsColours ? "colour" : scene.kind}
            onShow={showTab}
          />
          <div className="relative min-h-0 flex-1 overflow-hidden">
            <IconWall
              wall={wall}
              project={source.label}
              kind={scene.kind}
              items={stock.items}
              thumbs={thumbs.data}
              keep={scene.laid.keep}
              marked={scene.laid.groups ? null : chosen}
              covered={scene.laid.groups !== null}
              onPick={(item) => {
                void search.pick(item);
                focusField();
              }}
              onEmpty={deselect}
              onColumns={setColumns}
            />
            <canvas
              ref={arrival}
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 size-full phone:h-[calc(100%-2.25rem)]"
            />
            <Notice
              count={stock.items.length}
              project={project}
              ready={thumbs.data !== undefined}
              failed={thumbs.isError}
            />
            {shown ? (
              <Matches
                scene={shown}
                leaving={leaving}
                columns={columns}
                rowHeight={wall.current?.layout.stepY ?? 1}
                origin={origin}
                onChoose={search.choose}
                onOpen={search.pick}
                onBack={() => {
                  search.back();
                  focusField();
                }}
                onShowKind={search.showKind}
                checked={<Checked stock={stock} kind={scene.kind} reach={source.reach} />}
                onHome={goHome}
                onEmpty={deselect}
                onCover={(height) => wall.current?.cover(height)}
              />
            ) : null}
            {wantsColours && !isOnColours ? (
              <ColoursNotice
                project={project}
                isEmpty={palette !== undefined}
                hasFailed={colours.isError}
                onRetry={() => void colours.refetch()}
              />
            ) : null}
          </div>
        </main>
        <aside
          aria-label="Details"
          className="relative overflow-hidden border-t border-border bg-sunken phone:border-t-0 phone:border-l"
        >
          <Panel
            scene={scene}
            stock={stock}
            sets={sets}
            label={source.label}
            project={project}
            reach={source.reach}
            problem={search.problem}
            checking={search.checking}
            copied={copied}
            origin={origin}
            onCopyText={copyText}
            onOpen={search.pick}
            onTidy={setTidying}
            say={setSpoken}
            onChooseFile={chooseFile}
            onSample={({ name, svg }) => {
              void search.check(svgPicture(svg, name));
              focusField();
            }}
          />
        </aside>
        <p role="status" className="sr-only">
          {spoken}
        </p>
      </div>
      {isOnColours && palette ? (
        <ColourScreen
          source={source}
          palette={palette}
          asked={colourAsked}
          tabs={countTabs(stocks, palette.colours.length)}
          sets={sets}
          onShow={showTab}
          onTidy={(stop) => {
            setColourAsked(null);
            setTidying(stop);
          }}
        />
      ) : null}
      {isTidying ? (
        <TidyUp
          source={source}
          stocks={stocks}
          thumbs={thumbs.data}
          sets={sets}
          stop={tidying}
          onLeave={leaveTidyUp}
        />
      ) : null}
      {over ? <DropHere /> : null}
    </ThumbUrls>
  );
}

type ColoursNoticeProps = {
  project: string;
  isEmpty: boolean;
  hasFailed: boolean;
  onRetry: () => void;
};

function ColoursNotice({ project, isEmpty, hasFailed, onRetry }: ColoursNoticeProps) {
  let text = `Reading the colours in ${project}’s code. The first time can take a few seconds.`;
  if (isEmpty) text = `There are no colours in ${project}’s code yet.`;
  if (hasFailed) text = "The colours couldn’t be read.";
  return (
    <div role="status" className="absolute inset-0 z-3 bg-surface px-5 pt-4.5 text-lg">
      <p className="max-w-[44ch] text-pretty">{text}</p>
      {hasFailed ? (
        <TextLink onClick={onRetry} className="mt-3">
          Try again
        </TextLink>
      ) : null}
    </div>
  );
}

type NoticeProps = { count: number; project: string; ready: boolean; failed: boolean };

function Notice({ count, project, ready, failed }: NoticeProps) {
  let text: string | null = null;
  if (count === 0) {
    text = `No images in ${project} yet. Dittosaur looks for SVG, PNG, JPG, WebP and GIF files.`;
  } else if (failed) {
    text = "The images couldn’t be loaded. Check that Dittosaur is still running, then reload.";
  } else if (!ready) {
    text = `Loading ${plural(count, "image")}…`;
  }
  if (!text) return null;
  return (
    <p
      role="status"
      className="absolute inset-x-5 top-4.5 max-w-[44ch] animate-[appear_160ms_300ms_both] text-lg text-pretty"
    >
      {text}
    </p>
  );
}

function DropHere() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-30 flex animate-appear items-center justify-center bg-sunken-2/90"
    >
      <p className="text-hero font-bold">Drop it</p>
    </div>
  );
}
