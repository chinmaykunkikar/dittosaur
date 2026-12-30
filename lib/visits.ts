import { z } from "zod";

const KEY = "dittosaur:visits";
const Visits = z.record(z.string(), z.object({ since: z.number(), at: z.number() }));

type Visit = { since: number; at: number };

const sameDay = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString();

export function nextVisit(last: Visit | undefined, now: number): Visit {
  if (!last) return { since: now, at: now };
  return { since: sameDay(last.at, now) ? last.since : last.at, at: now };
}

function readVisits(): Record<string, Visit> {
  try {
    return Visits.parse(JSON.parse(localStorage.getItem(KEY) ?? "{}"));
  } catch {
    return {};
  }
}

export function noteVisit(sourceId: number, mayBeFirst: boolean): number | null {
  const visits = readVisits();
  const last = visits[sourceId];
  if (!last && !mayBeFirst) return null;
  const visit = nextVisit(last, Date.now());
  localStorage.setItem(KEY, JSON.stringify({ ...visits, [sourceId]: visit }));
  return visit.since;
}
