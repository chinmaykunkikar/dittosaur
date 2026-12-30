"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Wordmark } from "@/components/Wordmark";
import { cn } from "@/lib/cn";
import { holdsColour } from "@/lib/colour/ask";
import type { Source } from "@/lib/db/schema";
import { useCopying } from "@/lib/hooks/useCopying";
import { useIsPhone } from "@/lib/hooks/useIsPhone";
import { useLastVisit } from "@/lib/hooks/useLastVisit";
import { useLingering } from "@/lib/hooks/useLingering";
import { useSteady } from "@/lib/hooks/useSteady";
import { usePalette } from "@/lib/queries/colours";
import { useMeanings, useRefreshStock, useThumbs } from "@/lib/queries/stock";
import { useCarriedMerges, useSets } from "@/lib/queries/tidy";
import { svgPicture } from "@/lib/search/picture";
import { type SAMPLES, STAR } from "@/lib/search/samples";
import { type Item, type Stocks, withFresh } from "@/lib/search/stock";
import { useKeys } from "@/lib/search/useKeys";
import { usePastedText } from "@/lib/search/usePastedText";
import { usePictureInput } from "@/lib/search/usePictureInput";
import { useSearch } from "@/lib/search/useSearch";
import { FILTER_LABELS, type FilterKey, filtered } from "@/lib/search/views";
import { matchHeadline, placeText, plural, shortProject, usesText } from "@/lib/search/wording";
import type { Stop } from "@/lib/tidy/round";
import type { Wall } from "@/lib/wall/wall";
import { type Asked, ColourScreen } from "../colours/ColourScreen";
import { Curtain, ReadingColours } from "../colours/Curtain";
import { PANEL, SCREEN, SLIDES_UP } from "../layout";
import { TidyUp } from "../tidy/TidyUp";
import { Tour } from "../tour/Tour";
import { Bar } from "./Bar";
import { Checked } from "./Checked";
import { originIn } from "./flight";
import { IconWall } from "./IconWall";
import { countTabs, KindTabs, type Tab } from "./KindTabs";
import { Matches } from "./Matches";
import { ColoursNotice, DropHere, Notice } from "./Notices";
import { Panel, PhoneSheet } from "./Panel";
import { PasteLine } from "./PasteLine";
import { ThumbUrls } from "./Thumb";
import { useDetails } from "./useDetails";
import { useThumbUrls } from "./useThumbUrls";
import { useWave } from "./useWave";

const LEAVING_MS = 120;
const TYPING_PAUSE_MS = 600;

type Props = { source: Source; stocks: Stocks; isUpToDate?: boolean };

export function SearchScreen({ source, stocks: latest, isUpToDate = false }: Props) {
  const since = useLastVisit(source.id, isUpToDate);
  const read = useSteady(latest);
  const stocks = useMemo(() => withFresh(read, since), [read, since]);
  const thumbs = useThumbs(source.id);
  const meanings = useMeanings().data;
  const [columns, setColumns] = useState(8);
  const [pointed, setPointed] = useState<Item | null>(null);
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
  const isCounted = Boolean(source.lastIndexedAt);
  const found = useSets(source.id).data;
  const sets = isCounted ? found : undefined;
  useCarriedMerges(source.id, sets);
  const [tidying, setTidying] = useState<Stop | null>(null);
  const isTidying = tidying !== null && sets !== undefined && thumbs.data !== undefined;
  const [colourAsked, setColourAsked] = useState<Asked | null>(null);
  const wantsColours = colourAsked !== null && !isTidying;
  const colours = usePalette(source.id, wantsColours || (isCounted && thumbs.data !== undefined));
  const palette = colours.data;
  const askColour = (text: string) => {
    const hungAt = palette ? null : performance.now();
    setColourAsked((was) => ({ text, hungAt: was ? was.hungAt : hungAt }));
    if (colours.isError) void colours.refetch();
  };
  const isOnColours = wantsColours && !!palette?.colours.length;
  const { shown, leaving } = useLingering(scene.laid.groups ? scene : null, LEAVING_MS);
  const arrival = useWave(wall, thumbs.data, stock.items, source.id);
  const origin = useMemo(() => originIn(wall, stock), [stock]);
  const say = useCallback((item: Item) => setSpoken(`${item.name}, ${usesText(item)}`), []);
  const isPhone = useIsPhone();
  const focusField = () => {
    const target = isPhone ? document.getElementById("wall") : field.current;
    target?.focus({ preventScroll: true });
  };
  const state = useDetails({ isPhone, search, wall });
  const { details, sheet } = state;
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
    if (opens) askColour(text);
    return opens;
  });
  const showTab = (tab: Tab) => {
    if (tab === "colour") {
      askColour("");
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
    if (getSelection()?.type === "Range" || state.letGo()) return;
    if (view.type === "pick") goHome();
  };
  const announce = (item: Item, key: "Tab" | "Enter") =>
    setSpoken(`${item.name}, ${usesText(item)}. Press ${key} for the details.`);
  const pick = (item: Item) => {
    state.pick(item);
    announce(item, "Tab");
  };
  const lookAt = (item: Item) => {
    state.fromAfar(item);
    announce(item, "Tab");
  };
  const choose = (item: Item) => {
    void search.choose(item);
    state.peek();
    announce(item, "Enter");
  };
  const openSimilar = (item: Item, beside?: Item) => {
    state.forget();
    void search.pick(item, { beside });
    focusField();
  };
  const toggleFilter = (key: FilterKey) => {
    if (state.reopen(key)) return;
    search.toggleFilter(key);
    const isOff = view.type === "filter" && view.key === key;
    const lit = filtered(stock, key).length.toLocaleString("en");
    setSpoken(isOff ? plural(stock.items.length, scene.kind) : `${lit} ${FILTER_LABELS[key]}`);
  };
  const showNew = () => {
    toggleFilter("fresh");
    requestAnimationFrame(() => document.querySelector<HTMLElement>("#details button")?.focus());
  };
  const trySample = ({ name, svg }: (typeof SAMPLES)[number]) => {
    void search.check(svgPicture(svg, name));
    focusField();
  };
  const startTour = () => {
    setTidying(null);
    setColourAsked(null);
    void search.open({ type: "all" }, "icon");
    focusField();
  };
  const place = view.type === "check" && !chosen ? view.check.match.place : null;
  useKeys({
    field,
    wall,
    stock,
    search,
    pick,
    letGo: () => state.letGo(true),
    enter: state.enter,
    say,
  });

  const { title, groups } = scene.laid;
  const isOpen = sheet !== null;
  useEffect(() => {
    if (view.type !== "search" || !title || isOpen) return;
    const next = chosen
      ? `${chosen.name} is chosen. Press Enter for the details.`
      : "Nothing is chosen.";
    const timer = setTimeout(() => setSpoken(`${title}. ${next}`), TYPING_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [view, title, chosen, isOpen]);

  const hasNearest = Boolean(groups?.length);
  useEffect(() => {
    if (view.type !== "check") return;
    const headline = matchHeadline(view.check.match, project, hasNearest).title;
    const suggested = place && placeText(place, true);
    const about = suggested && `${suggested.title}: ${place.path}. ${suggested.note}`;
    const path = chosen ? `${chosen.written}.` : about;
    setSpoken(path ? `${headline}. ${path}` : headline);
  }, [view, chosen, place, project, hasNearest]);

  const other = scene.kind === "icon" ? "picture" : "icon";
  const shared = {
    scene,
    stock,
    sets,
    label: source.label,
    project,
    reach: source.reach,
    problem: search.problem,
    checking: search.checking,
    copied,
    origin,
    onCopyText: copyText,
    onOpen: (item: Item) => openSimilar(item),
    onTidy: setTidying,
    say: setSpoken,
    onChooseFile: chooseFile,
    onSample: trySample,
    since,
    newElsewhere: stocks[other].fresh.length,
    onLook: lookAt,
    onCompare: openSimilar,
    onShowNew: showNew,
    onShowKind: showTab,
  };
  const hasTour = stocks.icon.items.length > 0;
  const hungAt = wantsColours && colours.isPending ? colourAsked.hungAt : null;

  return (
    <ThumbUrls value={urlOf}>
      <div
        inert={isTidying || isOnColours}
        className={cn(SCREEN, "h-full", (isTidying || isOnColours) && "isolate")}
      >
        <Bar
          field={field}
          source={source}
          stock={stock}
          images={stocks.icon.items.length + stocks.picture.items.length}
          hasTour={hasTour}
          scene={scene}
          sets={sets}
          onTidy={setTidying}
          onType={search.type}
          onFilter={toggleFilter}
        />
        {hasTour ? (
          <Tour
            sourceId={source.id}
            scene={scene}
            context={context}
            isPhone={isPhone}
            isAnswerOpen={!isPhone || sheet?.way === "answer"}
            isTidying={isTidying}
            isAway={isTidying || wantsColours || over || search.checking || !thumbs.data}
            wall={wall}
            onStart={startTour}
            onTry={() => trySample(STAR)}
            onHome={goHome}
            onShowCopies={() => toggleFilter("copies")}
            onPoint={setPointed}
            onLetGo={focusField}
          />
        ) : null}
        <p className="hidden items-center border-b border-l border-border bg-surface px-6 pb-1 text-2xl font-bold phone:flex">
          <Wordmark />
        </p>
        <main className="flex min-h-0 min-w-0 flex-col bg-surface max-phone:[--line:3rem]">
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
              marked={scene.laid.groups ? null : (chosen ?? pointed)}
              covered={scene.laid.groups !== null}
              onPick={pick}
              onEmpty={deselect}
              onColumns={setColumns}
              isUnderSheet={isOpen}
              open={details.way === "wall" ? details.item : null}
            />
            <canvas
              ref={arrival}
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-[calc(100%-var(--line,0rem))] w-full"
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
                isUnderSheet={isOpen}
                onChoose={choose}
                onOpen={shared.onOpen}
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
            {isPhone ? (
              <PasteLine {...shared} kind={scene.kind} isHome={!groups && view.type !== "filter"} />
            ) : null}
            {hungAt === null ? null : <Curtain hungAt={hungAt} />}
            {wantsColours && !isOnColours && !colours.isPending ? (
              <ColoursNotice
                project={project}
                hasFailed={colours.isError}
                onRetry={() => void colours.refetch()}
              />
            ) : null}
          </div>
        </main>
        {isPhone && !wantsColours ? (
          <PhoneSheet state={state} shared={shared} onPick={lookAt} />
        ) : null}
        {!isPhone && !wantsColours ? (
          <Panel state={state} shared={shared} onPick={lookAt} onHome={goHome} />
        ) : null}
        {wantsColours && (hungAt !== null || !isPhone) ? (
          <aside
            className={cn(
              PANEL,
              SLIDES_UP,
              "max-phone:fixed max-phone:inset-x-0 max-phone:bottom-0 max-phone:z-20",
            )}
          >
            {hungAt === null ? null : <ReadingColours />}
          </aside>
        ) : null}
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
