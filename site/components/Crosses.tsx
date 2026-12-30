import type { StockImage } from "@/lib/db/queries/stock";
import { word } from "@/lib/tidy/wording";
import { fileNameOf } from "@/site/stage/cast";
import { Lead, Section, Stress, Title } from "./Section";

const LIST = new Intl.ListFormat("en");

export function Crosses({ crosses }: { crosses: StockImage[] }) {
  const missed = crosses.map(fileNameOf).filter((name) => !name.includes("close"));
  return (
    <Section scene="crosses" labelledBy="crosses">
      <Title id="crosses">
        File names hide what <Stress>you have.</Stress>
      </Title>
      <Lead>
        This project has {word(crosses.length)} cross icons. Search for “close” and you miss{" "}
        {LIST.format(missed)}. Want a new close icon? That’s {word(crosses.length)} files to change.
      </Lead>
      <ul className="sr-only">
        {crosses.map((icon) => (
          <li key={icon.id}>{icon.path}</li>
        ))}
      </ul>
    </Section>
  );
}
