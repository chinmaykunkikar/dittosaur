import { useLingering } from "@/lib/hooks/useLingering";
import type { Item } from "@/lib/search/stock";
import { PANEL } from "../layout";
import { Answer } from "./Answer";
import { FileDetails } from "./FileDetails";
import { Ledger } from "./Ledger";
import { Key } from "./Matches";
import { Sheet } from "./Sheet";
import { Start, type StartProps } from "./Start";
import type { Details, useDetails } from "./useDetails";

const LEAVING_MS = 120;

type State = ReturnType<typeof useDetails>;
type Shared = Omit<StartProps, "isSheet">;
type PanelProps = {
  state: State;
  shared: Shared;
  onPick: (item: Item) => void;
  onHome: () => void;
};

const labelOf = ({ item }: Details) => (item ? `Details of ${item.name}` : "Details");

export function Panel({ state, shared, onPick, onHome }: PanelProps) {
  const { details, letGo } = state;
  const { way, scene } = details;
  const isOverList = way === "wall" && scene.trail.length > 1;
  return (
    <aside id="details" aria-label={labelOf(details)} className={PANEL}>
      {way === "wall" || way === "list" ? (
        <button
          type="button"
          onClick={() => letGo() || onHome()}
          className="flex h-11 flex-none cursor-pointer items-center justify-between border-b border-border bg-surface px-6 text-sm font-semibold hover:bg-sunken focus-visible:outline-2 focus-visible:-outline-offset-3 focus-visible:outline-accent"
        >
          {isOverList ? "Back" : `All ${scene.kind}s`}
          <Key>esc</Key>
        </button>
      ) : null}
      <Contents details={details} shared={{ ...shared, isSheet: false }} onPick={onPick} />
    </aside>
  );
}

export function PhoneSheet({ state, shared, onPick }: Omit<PanelProps, "onHome">) {
  const { sheet, back, letGo } = state;
  const { shown, leaving } = useLingering(sheet, LEAVING_MS);
  if (!shown) return null;
  return (
    <Sheet
      key={shown.way}
      label={labelOf(shown)}
      leaving={leaving}
      onClose={() => letGo()}
      onBack={shown.way === "wall" ? back : null}
    >
      <Contents
        details={shown}
        shared={{ ...shared, scene: shown.scene, isSheet: true }}
        onPick={onPick}
      />
    </Sheet>
  );
}

type ContentsProps = { details: Details; shared: StartProps; onPick: (item: Item) => void };

function Contents({ details: { way, item, scene }, shared, onPick }: ContentsProps) {
  const { view, kind } = scene;
  if (item) return <FileDetails key={item.id} {...shared} item={item} />;
  if (way === "start") return <Start {...shared} />;
  if (view.type === "filter") {
    return (
      <Ledger
        key={`${kind} ${view.key}`}
        {...shared}
        filter={view.key}
        kind={kind}
        onOpen={onPick}
      />
    );
  }
  return <Answer {...shared} />;
}
