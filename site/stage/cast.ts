import type { StockImage } from "@/lib/db/queries/stock";
import type { CopySet } from "@/lib/tidy/status";
import type { Cells } from "./sheet";

export type Cast = Cells & {
  names: string[];
  packages: string[];
  pale: boolean[];
  crosses: number[];
  pairs: number[][];
  stars: { filled: number; outline: number };
  lights: number[];
};

export const fileNameOf = ({ path }: { path: string }) => path.slice(path.lastIndexOf("/") + 1);
export const packageOf = ({ path }: { path: string }) => path.split("/")[1] ?? path;

type Roles = Pick<Cast, "stars" | "lights"> & { crosses: StockImage[]; sets: CopySet[] };

export function castOf(cells: Cells, images: StockImage[], roles: Roles): Cast {
  const byId = new Map(images.map((image) => [image.id, image]));
  const members = cells.ids.map((id) => {
    const image = byId.get(id);
    if (!image) throw new Error(`the demo has no icon ${id}`);
    return image;
  });
  return {
    ...cells,
    names: members.map(fileNameOf),
    packages: members.map(packageOf),
    pale: members.map(({ pale }) => pale),
    crosses: roles.crosses.map(({ id }) => id),
    pairs: roles.sets.map(({ copies }) => copies.map(({ id }) => id)),
    stars: roles.stars,
    lights: roles.lights,
  };
}
