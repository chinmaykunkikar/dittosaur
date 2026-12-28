export const DINOSAUR =
  "M3 80C17 79 25 72 32 62C39 52 49 47 60 47C71 47 77 42 79 31C81 17 87 9 99 9C110 9 117 15 117 23C117 29 113 32 107 32H101C97 32 95 34 95 39C95 53 93 63 88 71L34 79C25 85 13 87 3 80Z";
export const BODY =
  "M30.6 64C31.1 63.4 31.5 62.7 32 62C39 52 49 47 60 47H62C73 47 83 52 90 62C90.5 62.7 90.9 63.4 91.4 64C90.5 66.5 89.4 68.8 88 71L61 75L34 71C32.6 68.8 31.5 66.5 30.6 64Z";
export const LEGS = "M34 71H88V94H73V80C65 82 57 82 49 80V94H34Z";
const EYE = "M99 19a4 4 0 1 0 8 0a4 4 0 1 0-8 0";
const MIRRORED = "matrix(-1 0 0 1 122 0)";

export const FRAME = "3 9 116 85";

export function Dinosaur({ className, mirrored }: { className: string; mirrored?: boolean }) {
  return (
    <g className={className} transform={mirrored ? MIRRORED : undefined}>
      <path d={DINOSAUR} />
      <path className="fill-white" d={EYE} />
    </g>
  );
}

export function Dinosaurs() {
  return (
    <>
      <Dinosaur className="fill-theirs" />
      <Dinosaur className="fill-yours" mirrored />
      <path className="fill-text" d={BODY + LEGS} />
    </>
  );
}

export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox={FRAME} aria-hidden="true" className={className}>
      <Dinosaurs />
    </svg>
  );
}
