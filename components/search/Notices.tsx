import { plural } from "@/lib/search/wording";
import { TextLink } from "../tidy/parts";

type ColoursNoticeProps = {
  project: string;
  isEmpty: boolean;
  hasFailed: boolean;
  onRetry: () => void;
};

export function ColoursNotice({ project, isEmpty, hasFailed, onRetry }: ColoursNoticeProps) {
  let text = `Reading the colours in ${project}’s code. The first time can take a few seconds.`;
  if (isEmpty) text = `There are no colours in ${project}’s code yet.`;
  if (hasFailed) text = "The colours couldn’t be read.";
  return (
    <div role="status" className="absolute inset-0 z-3 bg-surface px-5 pt-4.5 text-lg">
      <p className="max-w-[44ch] text-pretty">{text}</p>
      {hasFailed ? (
        <TextLink onClick={onRetry} className="mt-3">
          Try again
        </TextLink>
      ) : null}
    </div>
  );
}

type NoticeProps = { count: number; project: string; ready: boolean; failed: boolean };

export function Notice({ count, project, ready, failed }: NoticeProps) {
  let text: string | null = null;
  if (count === 0) {
    text = `No images in ${project} yet. Dittosaur looks for SVG, PNG, JPG, WebP and GIF files.`;
  } else if (failed) {
    text = "The images couldn’t be loaded. Check that Dittosaur is still running, then reload.";
  } else if (!ready) {
    text = `Loading ${plural(count, "image")}…`;
  }
  if (!text) return null;
  return (
    <p
      role="status"
      className="absolute inset-x-5 top-4.5 max-w-[44ch] animate-[appear_160ms_300ms_both] text-lg text-pretty"
    >
      {text}
    </p>
  );
}

export function DropHere() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-30 flex animate-appear items-center justify-center bg-sunken-2/90"
    >
      <p className="text-hero font-bold">Drop it</p>
    </div>
  );
}
