import { type RefObject, useCallback } from "react";
import { useLingering } from "@/lib/hooks/useLingering";
import { hangFrom, type Placement, placeBeside, placeUnder } from "@/lib/search/beside";
import type { Wall } from "@/lib/wall/wall";
import { Beside } from "./Beside";
import { Details } from "./Details";
import { Ledger } from "./Ledger";
import { Panel, type PanelProps } from "./Panel";
import { type BesideState, openersOf, type Pop } from "./useBeside";

const LEAVING_MS = 120;

type Props = BesideState & {
  isPhone: boolean;
  wall: RefObject<Wall | null>;
  panel: PanelProps;
};

export function Popped({ pop, back, dismiss, fromAfar, isPhone, wall, panel }: Props) {
  const { shown, leaving } = useLingering(pop, LEAVING_MS);
  const place = useCallback(
    (before: Placement | null) => {
      const engine = wall.current;
      if (!shown || !engine) return null;
      const opener = openersOf(shown)[0]?.getBoundingClientRect();
      if (shown.way === "wall" && shown.item) {
        return placeBeside(engine.boxOf(shown.item), engine.area, before);
      }
      if (!opener) return null;
      if (shown.way === "list") return hangFrom(opener, engine.area);
      return placeUnder(opener, engine.area, before);
    },
    [shown, wall],
  );
  const from = useCallback(() => (shown ? openersOf(shown) : []), [shown]);
  if (!shown) return null;
  return (
    <Beside
      key={shown.way}
      place={place}
      from={from}
      label={shown.item ? `Details of ${shown.item.name}` : "Details"}
      isSheet={isPhone}
      leaving={leaving}
      onClose={() => dismiss()}
      onBack={shown.way === "wall" ? back : null}
    >
      <Contents shown={shown} panel={{ ...panel, scene: shown.scene }} fromAfar={fromAfar} />
    </Beside>
  );
}

type ContentsProps = { shown: Pop; panel: PanelProps } & Pick<BesideState, "fromAfar">;

function Contents({ shown, panel, fromAfar }: ContentsProps) {
  const { way, item, scene } = shown;
  if (item) return <Details key={item.id} {...panel} item={item} />;
  if (way === "list" && scene.view.type === "filter") {
    return <Ledger {...panel} filter={scene.view.key} kind={scene.kind} onOpen={fromAfar} />;
  }
  return <Panel {...panel} />;
}
