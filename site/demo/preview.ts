import type { Item } from "@/lib/search/stock";

export function previewUrl({ id }: Item): string {
  return `/demo/files/${id}.svg`;
}
