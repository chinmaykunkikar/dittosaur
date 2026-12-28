import type { StockImage, UsageRow } from "@/lib/db/queries/stock";
import type { PictureMatch } from "@/lib/match/answer";

export type Plate = { x: number; y: number; side: number };
export type Printed = { href: string; plate: Plate };

export type Sample = {
  name: string;
  svg: string;
  plate: Plate;
  match: PictureMatch;
  found: StockImage | null;
  foundPlate: Plate | null;
  usages: UsageRow[];
};
