"use client";

import { type RefObject, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Wordmark } from "@/components/Wordmark";
import { cn } from "@/lib/cn";
import { holdsColour } from "@/lib/colour/ask";
import type { Source } from "@/lib/db/schema";
import { useCopying } from "@/lib/hooks/useCopying";
import { useIsPhone } from "@/lib/hooks/useIsPhone";
import { useLingering } from "@/lib/hooks/useLingering";
import { usePalette } from "@/lib/queries/colours";
import { useMeanings, useRefreshStock, useThumbs } from "@/lib/queries/stock";
import { useCarriedMerges, useSets } from "@/lib/queries/tidy";
import { svgPicture } from "@/lib/search/picture";
import type { Item, Stock, Stocks } from "@/lib/search/stock";
import { useKeys } from "@/lib/search/useKeys";
import { usePastedText } from "@/lib/search/usePastedText";
import { usePictureInput } from "@/lib/search/usePictureInput";
import { useSearch } from "@/lib/search/useSearch";
import { matchHeadline, placeText, plural, shortProject, usesText } from "@/lib/search/wording";
import { useExplorerStore } from "@/lib/store";
import type { Stop } from "@/lib/tidy/round";
import type { Wall } from "@/lib/wall/wall";
import { ColourScreen } from "../colours/ColourScreen";
import { TidyUp } from "../tidy/TidyUp";
import { Bar } from "./Bar";
import { Checked } from "./Checked";
import type { Spot } from "./flight";
import { HoverLabel } from "./HoverLabel";
import { IconWall } from "./IconWall";
import { countTabs, KindTabs, type Tab } from "./KindTabs";
import { LayoutSwitch } from "./LayoutSwitch";
import { Matches } from "./Matches";
import { ColoursNotice, DropHere, Notice } from "./Notices";
import { Panel, type PanelProps } from "./Panel";
import { PasteLine } from "./PasteLine";
import { Popped } from "./Popped";
import { Strip } from "./Strip";
import { ThumbUrls } from "./Thumb";
import { useBeside } from "./useBeside";
import { useThumbUrls } from "./useThumbUrls";
import { useWave } from "./useWave";

const LEAVING_MS = 120;
const TYPING_PAUSE_MS = 600;
const WITH_SIDEBAR =
  "grid-rows-[auto_minmax(0,1fr)_auto] phone:grid-cols-[minmax(0,1fr)_21.25rem] phone:grid-rows-[auto_minmax(0,1fr)] wide:grid-cols-[minmax(0,1fr)_22.5rem] full:grid-cols-[minmax(0,1fr)_25rem]";
const WITHOUT_SIDEBAR = "grid-rows-[auto_minmax(0,1fr)] phone:grid-cols-[minmax(0,1fr)_auto]";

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
  const isPhone = useIsPhone();
  const { isBeside, setBeside } = useExplorerStore();
  const beside = useBeside({ isOn: isBeside, isPhone, search, wall });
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
    if (getSelection()?.type === "Range" || beside.dismiss()) return;
    if (view.type === "pick") goHome();
  };
  const pick = (item: Item) => {
    if (isBeside) {
      beside.pick(item);
      setSpoken(`${item.name}, ${usesText(item)}. Press Tab for the details.`);
      return;
    }
    void search.pick(item);
  };
  const openSimilar = (item: Item) => {
    beside.forget();
    void search.pick(item);
    if (isBeside && !isPhone) focusField();
  };
  const switchLayout = (next: boolean) => {
    setBeside(next);
    search.relay(next);
    if (next) beside.keep();
    if (!isPhone) focusField();
  };
  const copy = (item: Item) => {
    copyText(item.written);
    beside.show(item);
  };
  const place = view.type === "check" && !chosen ? view.check.match.place : null;
  useKeys({
    field,
    wall,
    stock,
    search,
    pick,
    dismiss: () => beside.dismiss(true),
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

  const panel: PanelProps = {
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
    onOpen: openSimilar,
    onTidy: setTidying,
    say: setSpoken,
    onChooseFile: chooseFile,
    where: isPhone ? "above" : "on the left",
    onSample: ({ name, svg }) => {
      void search.check(svgPicture(svg, name));
      focusField();
    },
  };
  const hasStrip =
    isBeside && !isPhone && (shown?.view.type === "check" || shown?.view.type === "pick");
  const isUnderSheet = isPhone && beside.pop !== null;

  return (
    <ThumbUrls value={urlOf}>
      <div
        inert={isTidying || isOnColours}
        className={cn(
          "grid h-full grid-cols-[minmax(0,1fr)] wide:grid-rows-[4rem_minmax(0,1fr)]",
          isBeside ? WITHOUT_SIDEBAR : WITH_SIDEBAR,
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
          onFilter={(key) => beside.reopen(key) || search.toggleFilter(key)}
        />
        <p className="hidden items-center border-b border-l border-border bg-surface px-6 pb-1 text-2xl font-bold phone:flex">
          <Wordmark />
        </p>
        <main
          className={cn(
            "flex min-h-0 min-w-0 flex-col bg-surface",
            isBeside && "[--line:3rem] phone:col-span-2",
          )}
        >
          <KindTabs
            counts={countTabs(stocks, palette?.colours.length, scene.laid.found)}
            shown={wantsColours ? "colour" : scene.kind}
            onShow={showTab}
          >
            <LayoutSwitch isBeside={isBeside} onSwitch={switchLayout} />
          </KindTabs>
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
                pick(item);
                if (!isBeside) focusField();
              }}
              onEmpty={deselect}
              onColumns={setColumns}
              isUnderSheet={isUnderSheet}
              foot={
                isBeside
                  ? (hovered) => (
                      <>
                        <HoverLabel
                          item={hovered === beside.pop?.item ? null : hovered}
                          wall={wall}
                        />
                        <PasteLine
                          {...panel}
                          kind={scene.kind}
                          isHome={!groups && view.type !== "filter"}
                        />
                      </>
                    )
                  : undefined
              }
            />
            <canvas
              ref={arrival}
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-[calc(100%-var(--line,0rem))] w-full phone:h-[calc(100%-var(--line,2.25rem))]"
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
                strip={hasStrip ? <Strip {...panel} scene={shown} where="below" /> : null}
                isUnderSheet={isUnderSheet}
                onChoose={(item) => {
                  void search.choose(item);
                  beside.show(item);
                }}
                onOpen={openSimilar}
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
        {isBeside ? (
          <Popped {...beside} isPhone={isPhone} wall={wall} panel={panel} />
        ) : (
          <aside
            aria-label="Details"
            className="relative overflow-hidden border-t border-border bg-sunken phone:border-t-0 phone:border-l"
          >
            <Panel {...panel} />
          </aside>
        )}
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
