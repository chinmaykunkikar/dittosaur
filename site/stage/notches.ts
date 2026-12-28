const QUIET_MS = 130;
const TRACKPAD_RATIO = 3;

export type Stretch = { top: number; bottom: number };

type Moved = { at: number; down: boolean; height: number; sections: Stretch[]; end: number };

export function restAfter({ at, down, height, sections, end }: Moved): number | null {
  const here = sections.findIndex(({ top, bottom }) => at >= top - 1 && at < bottom - 1);
  const section = sections[here];
  if (!section) return null;
  if (!down) {
    const last = Math.max(section.top, section.bottom - height);
    return at > last ? last : null;
  }
  if (Math.abs(at - section.top) <= 1 || at + height <= section.bottom) return null;
  return sections[here + 1]?.top ?? end;
}

function sectionsNow(): Stretch[] {
  return [...document.querySelectorAll("[data-scene]")].map((section) => {
    const { top, bottom } = section.getBoundingClientRect();
    return { top: top + window.scrollY, bottom: bottom + window.scrollY };
  });
}

const isNotch = (e: WheelEvent) => {
  const { wheelDeltaY = 0 } = e as WheelEvent & { wheelDeltaY?: number };
  return e.deltaY !== 0 && Math.abs(wheelDeltaY) !== TRACKPAD_RATIO * Math.abs(e.deltaY);
};

export function guideNotches(): () => void {
  const root = document.documentElement;
  let quiet: ReturnType<typeof setTimeout> | undefined;
  let isFree = false;
  const snapAgain = () => {
    isFree = false;
    root.style.removeProperty("scroll-snap-type");
  };
  const rest = (down: boolean) => {
    const height = root.clientHeight;
    const to = restAfter({
      at: window.scrollY,
      down,
      height,
      sections: sectionsNow(),
      end: root.scrollHeight - height,
    });
    if (to === null || Math.abs(to - window.scrollY) < 1) {
      snapAgain();
      return;
    }
    window.addEventListener("scrollend", snapAgain, { once: true });
    window.scrollTo({ top: to, behavior: "smooth" });
  };
  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey || !isNotch(e)) return;
    if (!isFree && !getComputedStyle(root).scrollSnapType.includes("mandatory")) return;
    isFree = true;
    root.style.setProperty("scroll-snap-type", "none");
    window.removeEventListener("scrollend", snapAgain);
    clearTimeout(quiet);
    quiet = setTimeout(rest, QUIET_MS, e.deltaY > 0);
  };
  window.addEventListener("wheel", onWheel, { passive: true });
  return () => {
    clearTimeout(quiet);
    window.removeEventListener("wheel", onWheel);
    window.removeEventListener("scrollend", snapAgain);
    snapAgain();
  };
}
