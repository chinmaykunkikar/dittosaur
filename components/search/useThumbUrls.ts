import { useEffect, useMemo } from "react";
import { previewUrl } from "@/lib/search/preview";
import type { Item } from "@/lib/search/stock";
import type { Thumbs } from "@/lib/wall/thumbs";

export function useThumbUrls(thumbs: Thumbs | undefined): (item: Item) => string {
  const { urlOf, forget } = useMemo(() => {
    const urls = new Map<number, string>();
    return {
      urlOf(item: Item) {
        const blob = thumbs?.blobs.get(item.id);
        if (!blob) return previewUrl(item);
        const url = urls.get(item.id) ?? URL.createObjectURL(blob);
        urls.set(item.id, url);
        return url;
      },
      forget() {
        for (const url of urls.values()) URL.revokeObjectURL(url);
        urls.clear();
      },
    };
  }, [thumbs]);
  useEffect(() => forget, [forget]);
  return urlOf;
}
