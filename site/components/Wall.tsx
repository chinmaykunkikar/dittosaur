import { cn } from "@/lib/cn";
import type { Answer } from "@/site/demo/answer";
import { frameAt, PHONE, type Sheet, sizeOf, WIDE } from "@/site/demo/wall";
import { Poster } from "./Poster";

const srcOf = ({ file }: Sheet) => `/demo/${file}`;

function placeOf(index: number, count: number): string {
  const phone = frameAt(index, count, PHONE);
  const wide = frameAt(index, count, WIDE);
  return `col-start-${phone.column} row-start-${phone.row} wide:col-start-${wide.column} wide:row-start-${wide.row}`;
}

type Props = { ids: number[]; answer: Answer; turn: number; className: string };

export function Wall({ ids, answer, turn, className }: Props) {
  const { found, yours, theirs } = answer;
  const phone = sizeOf(PHONE, ids.length);
  const wide = sizeOf(WIDE, ids.length);
  return (
    <figure className={className}>
      <figcaption className="mb-3.5 flex items-baseline justify-between gap-6 max-wide:sr-only">
        <span className="text-md font-semibold">The icons of an open source app</span>
        <Legend both={theirs !== null} />
      </figcaption>
      <div
        className={`grid max-w-xl grid-cols-${PHONE.columns} grid-rows-${phone.rows} wide:max-w-none wide:grid-cols-${WIDE.columns} wide:grid-rows-${wide.rows}`}
      >
        <Icons phone={phone} wide={wide} />
        <div
          key={turn}
          className={cn(
            "relative z-1 col-span-5 row-span-5 bg-white motion-reduce:animate-none",
            theirs && "outline-3 outline-theirs",
            turn === 0 ? "animate-found-first" : "animate-found",
            placeOf(found ? ids.indexOf(found.id) : -1, ids.length),
          )}
        >
          <div className="absolute inset-[12%]">
            <Poster
              yours={yours}
              theirs={theirs}
              landing={turn === 0 ? "animate-land-first" : "animate-land"}
              className="size-full"
            />
          </div>
        </div>
      </div>
    </figure>
  );
}

type Size = { width: number; height: number };

function Icons({ phone, wide }: { phone: Size; wide: Size }) {
  return (
    <picture className="col-span-full row-span-full">
      <source
        media="(width >= 1001px)"
        srcSet={srcOf(WIDE)}
        width={wide.width}
        height={wide.height}
      />
      <img
        src={srcOf(PHONE)}
        width={phone.width}
        height={phone.height}
        alt=""
        fetchPriority="high"
        className="h-auto w-full animate-recede opacity-20 motion-reduce:animate-none"
      />
    </picture>
  );
}

function Legend({ both }: { both: boolean }) {
  return (
    <span className="flex gap-x-5 text-sm">
      <span className="flex items-center gap-2">
        <span aria-hidden className="size-3 bg-yours" />
        Yours
      </span>
      {both ? (
        <span className="flex items-center gap-2">
          <span aria-hidden className="size-3 bg-theirs" />
          The project’s
        </span>
      ) : null}
    </span>
  );
}
