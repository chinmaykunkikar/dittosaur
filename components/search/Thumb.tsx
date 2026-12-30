import { createContext, useContext } from "react";
import { cn } from "@/lib/cn";
import { previewUrl } from "@/lib/search/preview";
import type { Item } from "@/lib/search/stock";

export const ThumbUrls = createContext<(item: Item) => string>(previewUrl);

type Props = { src: string; pale: boolean; className?: string };

export function Thumb({ src, pale, className }: Props) {
  if (pale) {
    return (
      <span className={cn("grid flex-none grid-rows-1 place-items-center bg-text", className)}>
        <Picture src={src} className="size-7/10" />
      </span>
    );
  }
  return <Picture src={src} className={cn("flex-none", className)} />;
}

function Picture({ src, className }: Omit<Props, "pale">) {
  return (
    // biome-ignore lint/performance/noImgElement: local previews and blob urls gain nothing from next/image
    <img src={src} alt="" draggable={false} className={cn("block object-contain", className)} />
  );
}

export function ItemThumb({ item, className }: { item: Item; className?: string }) {
  const urlOf = useContext(ThumbUrls);
  return <Thumb src={urlOf(item)} pale={item.pale} className={className} />;
}
