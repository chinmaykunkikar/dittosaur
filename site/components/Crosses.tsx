import type { StockImage } from "@/lib/db/queries/stock";
import { word } from "@/lib/tidy/wording";
import { BothWays } from "./BothWays";
import { Print } from "./Poster";

const WHOLE = { x: 0.5, y: 0.5, side: 1 };

const nameOf = ({ path }: StockImage) => path.slice(path.lastIndexOf("/") + 1);
const packageOf = ({ path }: StockImage) => path.split("/")[1] ?? path;
const distinct = (icons: StockImage[], of: (icon: StockImage) => string) =>
  new Set(icons.map(of)).size;
const isCross = (image: StockImage) => /^(kg-)?(close|cross)\.svg$/.test(nameOf(image));

type Props = { icons: StockImage[]; sourceId: number };

export function Crosses({ icons, sourceId }: Props) {
  const crosses = icons.filter(isCross);
  const missed = crosses.filter((icon) => !nameOf(icon).includes("close")).length;
  const names = icons.map((icon) => ({ id: icon.id, name: nameOf(icon) }));
  return (
    <section aria-labelledby="crosses" className="gutter mx-auto max-w-page pt-20 wide:pt-32">
      <div className="grid gap-x-12 gap-y-6 wide:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] wide:items-end">
        <h2 id="crosses" className="text-title font-bold text-balance">
          File names don’t tell you what you have.
        </h2>
        <p className="max-w-[48ch] text-lead text-pretty">
          This project has {word(crosses.length)} cross icons in{" "}
          {word(distinct(crosses, packageOf))} packages, under {word(distinct(crosses, nameOf))}{" "}
          names. Search the file names for “close” and you miss {word(missed)}.
        </p>
      </div>
      <ul className="mt-12 grid gap-x-[5%] gap-y-7 phone:grid-cols-5 wide:mt-16">
        {crosses.map((icon) => (
          <li key={icon.id} className="flex items-center gap-6 phone:block">
            <div className="aspect-square w-18 flex-none phone:w-full">
              <Print href={`/demo/files/${icon.id}.svg`} plate={WHOLE} ink="fill-theirs" />
            </div>
            <p className="min-w-0 phone:mt-6">
              <code className="block font-mono text-md wrap-anywhere">{nameOf(icon)}</code>
              <span className="mt-1 block text-sm text-text-3 wrap-anywhere">
                {packageOf(icon)}
              </span>
            </p>
          </li>
        ))}
      </ul>
      <BothWays names={names} crosses={crosses.map(({ id }) => id)} sourceId={sourceId} />
    </section>
  );
}
