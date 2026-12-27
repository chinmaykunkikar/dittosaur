import type { StockImage } from "@/lib/db/queries/stock";
import type { PictureMatch } from "@/lib/match/answer";
import { INK_SIDE, inkOf, printInk } from "@/lib/search/ink";
import { cutOut, type GivenPicture } from "@/lib/search/picture";
import type { Printed } from "@/site/components/Poster";
import { type DemoProject, demoJson } from "./data";
import { demoMatch } from "./match";
import type { Sample } from "./sample";

export type Answer = {
  name: string;
  yours: Printed;
  theirs: Printed | null;
  match: PictureMatch;
  found: StockImage | null;
};

const INK = "#1e2023";
const WHOLE = { x: 0.5, y: 0.5, side: 1 };

const fileUrl = ({ id }: StockImage) => `/demo/files/${id}.svg`;

export function sampleAnswer({ name, svg, plate, match, found, foundPlate }: Sample): Answer {
  return {
    name,
    yours: { href: `data:image/svg+xml,${encodeURIComponent(svg)}`, plate },
    theirs: found && foundPlate ? { href: fileUrl(found), plate: foundPlate } : null,
    match,
    found,
  };
}

async function printed(url: string, pale: boolean, isPasted: boolean): Promise<Printed> {
  const canvas = document.createElement("canvas");
  canvas.width = INK_SIDE;
  canvas.height = INK_SIDE;
  printInk(canvas, await inkOf(url, pale, isPasted), INK);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve));
  if (!blob) throw new Error("the picture could not be drawn");
  return { href: URL.createObjectURL(blob), plate: WHOLE };
}

export async function askGhost({ file, shown, name }: GivenPicture): Promise<Answer> {
  const [match, { images }] = await Promise.all([
    demoMatch(file),
    demoJson<DemoProject>("project"),
  ]);
  const found = images.find(({ id }) => id === match.lead) ?? null;
  const seen = URL.createObjectURL(match.part ? await cutOut(shown, match.part) : shown);
  const [yours, theirs] = await Promise.all([
    printed(seen, match.pale, true),
    found ? printed(fileUrl(found), found.pale, false) : null,
  ]);
  return { name: name ?? "Your picture", yours, theirs, match, found };
}
