import Providers from "@/app/providers";
import type { StockImage } from "@/lib/db/queries/stock";
import { type KnownNames, readKnownNames } from "@/lib/match/known-icons";
import { buildStocks, type Meaning } from "@/lib/search/stock";
import type { CopySet } from "@/lib/tidy/status";
import { Agents } from "@/site/components/Agents";
import { Copies } from "@/site/components/Copies";
import { Crosses } from "@/site/components/Crosses";
import { Ending } from "@/site/components/Ending";
import { Footer } from "@/site/components/Footer";
import { Header } from "@/site/components/Header";
import { Hero } from "@/site/components/Hero";
import { Local } from "@/site/components/Local";
import { ThroughTheCross, ThroughTheDinosaurs, ThroughTheStar } from "@/site/components/Passage";
import { Questions } from "@/site/components/Questions";
import { Start } from "@/site/components/Start";
import { Words } from "@/site/components/Words";
import agent from "@/site/demo/agent.json";
import type { DemoProject, DemoUsages } from "@/site/demo/data";
import type { Sample } from "@/site/demo/sample";
import samples from "@/site/demo/samples.json";
import wall from "@/site/demo/wall.json";
import { wordAnswer } from "@/site/demo/words";
import known from "@/site/public/demo/known.json";
import data from "@/site/public/demo/project.json";
import copySets from "@/site/public/demo/sets.json";
import allUsages from "@/site/public/demo/usages.json";

const WORDS = ["bin", "photo", "world", "magic", "present", "padlock", "calender"];

const { commit, date, source, images } = data as unknown as DemoProject;
const icons = images.filter(({ kind }) => kind === "icon");
const sets = copySets as unknown as CopySet[];
const usages = allUsages as unknown as DemoUsages;

const stocks = buildStocks(images);
const meanings = readKnownNames(known.icons as unknown as KnownNames).map(
  ({ words, tags }): Meaning => [words, tags],
);
const answers = Object.fromEntries(WORDS.map((word) => [word, wordAnswer(word, stocks, meanings)]));

function iconAt(ending: string): StockImage {
  const icon = icons.find(({ path }) => path.endsWith(ending));
  if (!icon) throw new Error(`the demo has no ${ending}`);
  return icon;
}

const stars = {
  filled: iconAt("/kg-star.svg"),
  outline: iconAt(agent.matches[0]?.relPath ?? "the outline star"),
};

const inSets = new Set(sets.flatMap(({ copies }) => copies.map(({ id }) => id)));
const usagesOfCopies = Object.fromEntries(
  Object.entries(usages).filter(([id]) => inSets.has(Number(id))),
);
const unreferenced = stocks.icon.unused.length;
const [lucide] = agent.notChecked.packages;

export default function Home() {
  return (
    <Providers>
      <Header />
      <main>
        <Hero samples={samples as unknown as Sample[]} icons={icons.length} wall={wall} />
        <Crosses icons={icons} sourceId={source.id} />
        <ThroughTheCross />
        <Words answers={answers} first="bin" sourceId={source.id} />
        <Copies sets={sets} usages={usagesOfCopies} unreferenced={unreferenced} />
        <ThroughTheStar />
        <Agents stars={stars} answer={agent} />
        <Local />
        <ThroughTheDinosaurs />
        <Start />
        <Questions drawings={agent.notChecked.drawings} fromPackage={lucide?.files ?? 0} />
        <Ending />
      </main>
      <Footer commit={commit} date={date} />
    </Providers>
  );
}
