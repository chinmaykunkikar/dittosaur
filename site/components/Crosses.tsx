import type { StockImage } from "@/lib/db/queries/stock";
import { word } from "@/lib/tidy/wording";
import { fileNameOf, packageOf } from "@/site/stage/cast";
import { Lead, Section, Title } from "./Section";

const distinct = (icons: StockImage[], of: (icon: StockImage) => string) =>
  new Set(icons.map(of)).size;

export function Crosses({ crosses }: { crosses: StockImage[] }) {
  const missed = crosses.filter((icon) => !fileNameOf(icon).includes("close")).length;
  return (
    <Section scene="crosses" labelledBy="crosses">
      <Title id="crosses">File names don’t tell you what you have.</Title>
      <Lead>
        This project has {word(crosses.length)} cross icons in {word(distinct(crosses, packageOf))}{" "}
        packages, under {word(distinct(crosses, fileNameOf))} names. Search the file names for
        “close” and you miss {word(missed)}.
      </Lead>
      <ul className="sr-only">
        {crosses.map((icon) => (
          <li key={icon.id}>{icon.path}</li>
        ))}
      </ul>
    </Section>
  );
}
