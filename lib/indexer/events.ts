import { EventEmitter } from "node:events";

export type StageFailure = { label: string; file: string; reason: string };

export type StageEvent =
  | { type: "run-start"; sourceId: number; label: string }
  | { type: "stage-start"; sourceId: number; stage: string }
  | {
      type: "stage-end";
      sourceId: number;
      stage: string;
      detail: string;
      ms: number;
      failures?: StageFailure[];
    }
  | { type: "run-end"; sourceId: number; ms: number }
  | { type: "run-error"; sourceId: number; ms: number; error: string };

type Bus = { emitter: EventEmitter; current: Map<number, StageEvent[]> };

const GLOBAL_KEY = Symbol.for("dittosaur.indexerEvents");

type GlobalStore = { [k: symbol]: Bus | undefined };

function bus(): Bus {
  const g = globalThis as unknown as GlobalStore;
  const open = g[GLOBAL_KEY];
  if (open) return open;
  const made = { emitter: new EventEmitter(), current: new Map() };
  made.emitter.setMaxListeners(100);
  g[GLOBAL_KEY] = made;
  return made;
}

export function indexerEvents(): EventEmitter {
  return bus().emitter;
}

export function eventsSoFar(): StageEvent[] {
  return [...bus().current.values()].flat();
}

export function emitStage(ev: StageEvent): void {
  const { emitter, current } = bus();
  if (ev.type === "run-end" || ev.type === "run-error") current.delete(ev.sourceId);
  else current.set(ev.sourceId, [...(current.get(ev.sourceId) ?? []), ev]);
  emitter.emit("event", ev);
}
