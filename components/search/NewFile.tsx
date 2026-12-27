import type { Place } from "@/lib/match/place";
import { placeText } from "@/lib/search/wording";
import { CopyLink, type CopyProps, LongPath } from "./CopyPath";

type Props = Pick<CopyProps, "copied" | "onCopyText"> & { place: Place; alone: boolean };

export function NewFile({ place, alone, copied, onCopyText }: Props) {
  const { title, note } = placeText(place, alone);
  return (
    <div>
      <h3 className="text-base font-bold">{title}</h3>
      <LongPath path={place.path} className="mt-1 text-2xs" />
      <CopyLink path={place.path} copied={copied} onCopyText={onCopyText} />
      <p className="mt-2 text-sm text-pretty text-text-3">{note}</p>
    </div>
  );
}
