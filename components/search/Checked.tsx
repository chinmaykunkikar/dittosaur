import type { Reach } from "@/lib/indexer/reach";
import { uncheckedText } from "@/lib/match/checked";
import type { Kind } from "@/lib/match/kind";
import type { Stock } from "@/lib/search/stock";
import { plural } from "@/lib/search/wording";

type Props = { stock: Stock; kind: Kind; reach: Reach | null };

export function Checked({ stock, kind, reach }: Props) {
  const compared = plural(stock.items.length, kind === "icon" ? "icon file" : "picture");
  const unchecked = kind === "icon" ? uncheckedText(reach) : null;
  return (
    <p className="text-pretty">
      Dittosaur checked {compared}. {unchecked}
    </p>
  );
}
