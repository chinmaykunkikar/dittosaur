const QUIET_MS = 130;
const STILL_MS = 160;
const TRACKPAD_RATIO = 3;
const BLANK_END = 56;

export type Stretch = { top: number; bottom: number };

type Moved = {
  from: number;
  at: number;
  down: boolean;
  height: number;
  sections: Stretch[];
  end: number;
};

const placeOf = (at: number, sections: Stretch[]) =>
  sections.findIndex(({ top, bottom }) => at >= top - 1 && at < bottom - 1);

export function restAfter({ from, at, down, height, sections, end }: Moved): number | null {
  const here = placeOf(at, sections);
  const section = sections[here];
  if (!section) return null;
  if (!down) {
    const last = Math.max(section.top, section.bottom - height);
    return at > last ? last : null;
  }
  if (Math.abs(at - section.top) <= 1 || at + height <= section.bottom) return null;
  const hasMoreToRead =
    placeOf(from, sections) === here && from + height < section.bottom - BLANK_END;
  if (hasMoreToRead) return section.bottom - height;
  return sections[here + 1]?.top ?? end;
}

function sectionsNow(): Stretch[] {
  return [...document.querySelectorAll("[data-scene]")].map((section) => {
    const { top, bottom } = section.getBoundingClientRect();
    return { top: top + window.scrollY, bottom: bottom + window.scrollY };
  });
}

export function whenStill(then: () => void): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const onScroll = () => {
    clearTimeout(timer);
    timer = setTimeout(then, STILL_MS);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  return () => {
    clearTimeout(timer);
    window.removeEventListener("scroll", onScroll);
  };
}

const isNotch = (e: WheelEvent) => {
  const { wheelDeltaY = 0 } = e as WheelEvent & { wheelDeltaY?: number };
  return e.deltaY !== 0 && Math.abs(wheelDeltaY) !== TRACKPAD_RATIO * Math.abs(e.deltaY);
};

export function guideNotches(headFor: (section: number) => void): () => void {
  const root = document.documentElement;
  let quiet: ReturnType<typeof setTimeout> | undefined;
  let isFree = false;
  let from = window.scrollY;
  let glidingTo: number | null = null;
  const snapAgain = () => {
    isFree = false;
    glidingTo = null;
    root.style.removeProperty("scroll-snap-type");
  };
  const glide = (at: number, down: boolean): boolean => {
    const height = root.clientHeight;
    const sections = sectionsNow();
    const to = restAfter({ from, at, down, height, sections, end: root.scrollHeight - height });
    if (to === null || Math.abs(to - window.scrollY) < 1) return false;
    if (to === glidingTo) return true;
    glidingTo = to;
    const ahead = placeOf(to, sections);
    if (ahead >= 0) headFor(ahead);
    window.scrollTo({ top: to, behavior: "smooth" });
    return true;
  };
  const rest = (down: boolean) => {
    quiet = undefined;
    if (!glide(window.scrollY, down)) snapAgain();
  };
  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey || !isNotch(e)) return;
    if (!isFree && !getComputedStyle(root).scrollSnapType.includes("mandatory")) return;
    const down = e.deltaY > 0;
    clearTimeout(quiet);
    quiet = setTimeout(rest, QUIET_MS, down);
    glidingTo = null;
    if (isFree) return;
    isFree = true;
    root.style.setProperty("scroll-snap-type", "none");
    glide(from + e.deltaY, down);
  };
  const stopWaiting = whenStill(() => {
    from = window.scrollY;
    if (isFree && quiet === undefined) snapAgain();
  });
  window.addEventListener("wheel", onWheel, { passive: true });
  return () => {
    stopWaiting();
    clearTimeout(quiet);
    window.removeEventListener("wheel", onWheel);
    snapAgain();
  };
}
