import Providers from "@/app/providers";
import type { StockImage } from "@/lib/db/queries/stock";
import { type KnownNames, readKnownNames } from "@/lib/match/known-icons";
import { buildStocks, type Meaning } from "@/lib/search/stock";
import type { CopySet } from "@/lib/tidy/status";
import { Agents } from "@/site/components/Agents";
import { Chooser, Copies } from "@/site/components/Copies";
import { Crosses } from "@/site/components/Crosses";
import { Ending } from "@/site/components/Ending";
import { Footer } from "@/site/components/Footer";
import { Header } from "@/site/components/Header";
import { Hero } from "@/site/components/Hero";
import { Local } from "@/site/components/Local";
import { Questions } from "@/site/components/Questions";
import { Stage } from "@/site/components/Stage";
import { Start } from "@/site/components/Start";
import { Words } from "@/site/components/Words";
import agent from "@/site/demo/agent.json";
import type { DemoProject } from "@/site/demo/data";
import type { Sample } from "@/site/demo/sample";
import samples from "@/site/demo/samples.json";
import cells from "@/site/demo/wall.json";
import { wordAnswer } from "@/site/demo/words";
import known from "@/site/public/demo/known.json";
import data from "@/site/public/demo/project.json";
import copySets from "@/site/public/demo/sets.json";
import { castOf, fileNameOf } from "@/site/stage/cast";

const WORDS = ["bin", "chain", "loading", "padlock", "magic", "arow"];

const { commit, date, source, images } = data as unknown as DemoProject;
const icons = images.filter(({ kind }) => kind === "icon");
const sets = copySets as unknown as CopySet[];

const stocks = buildStocks(images);
const meanings = readKnownNames(known.icons as unknown as KnownNames).map(
  ({ words, tags, name }): Meaning => [words, tags, name],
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

const crosses = icons.filter((icon) => /^(kg-)?(close|cross)\.svg$/.test(fileNameOf(icon)));
const cast = castOf(cells, icons, {
  crosses,
  sets,
  stars: { filled: stars.filled.id, outline: stars.outline.id },
  lights: ["/kg-close.svg", "/kg-card-type-divider.svg", "/kg-expand.svg"].map(
    (name) => iconAt(name).id,
  ),
});

const unreferenced = stocks.icon.unused.length;
const [lucide] = agent.notChecked.packages;

export default function Home() {
  return (
    <Providers>
      <Header />
      <main className="wide:grid wide:grid-cols-[var(--text-side)_minmax(0,1fr)]">
        <Stage cast={cast} />
        <div className="wide:col-start-1 wide:row-start-1">
          <Hero samples={samples as unknown as Sample[]} icons={icons.length} />
          <Crosses crosses={crosses} />
          <Words answers={answers} first="bin" sourceId={source.id} />
          <Copies count={sets.length} />
          <Chooser sets={sets} />
          <Agents say={agent.say} />
          <Local />
          <Start />
          <Questions
            drawings={agent.notChecked.drawings}
            fromPackage={lucide?.files ?? 0}
            unreferenced={unreferenced}
          />
          <Ending />
        </div>
      </main>
      <Footer commit={commit} date={date} />
    </Providers>
  );
}
