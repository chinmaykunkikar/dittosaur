import { z } from "zod";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Step } from "@/lib/tour/steps";

const OLD_UI_KEYS = ["pigmento:ui", "pika:ui"];

const uiStorage = createJSONStorage(() => {
  const storage = window.localStorage;
  return {
    getItem: (name: string) => {
      const current = storage.getItem(name);
      if (current !== null) return current;
      const oldKey = OLD_UI_KEYS.find((key) => storage.getItem(key) !== null);
      if (oldKey === undefined) return null;
      const old = storage.getItem(oldKey) as string;
      storage.setItem(name, old);
      storage.removeItem(oldKey);
      return old;
    },
    setItem: (name: string, value: string) => storage.setItem(name, value),
    removeItem: (name: string) => storage.removeItem(name),
  };
});

const PlannedMerge = z.object({
  kind: z.literal("merge-exact"),
  hashKey: z.string().min(1),
  keep: z.object({ relPath: z.string().min(1) }),
});

const OldPlan = z.object({ sourceId: z.number(), actions: z.array(z.unknown()) });

export type Carried = { sourceId: number; merges: { hash: string; keep: string }[] };

type SavedState = Pick<ExplorerState, "selectedSourceId" | "carried">;

export function migrateUiState(saved: unknown): SavedState {
  const { selectedSourceId, draftPlan } = (saved ?? {}) as {
    selectedSourceId?: number;
    draftPlan?: unknown;
  };
  const plan = OldPlan.safeParse(draftPlan).data;
  const merges = (plan?.actions ?? []).flatMap((action) => {
    const merge = PlannedMerge.safeParse(action).data;
    return merge ? [{ hash: merge.hashKey, keep: merge.keep.relPath }] : [];
  });
  return {
    selectedSourceId: selectedSourceId ?? null,
    carried: plan && merges.length > 0 ? { sourceId: plan.sourceId, merges } : null,
  };
}

type Visit = { since: number; at: number };

const sameDay = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString();

export function nextVisit(last: Visit | undefined, now: number): Visit {
  if (!last) return { since: now, at: now };
  return { since: sameDay(last.at, now) ? last.since : last.at, at: now };
}

export type ExplorerState = {
  selectedSourceId: number | null;
  setSelectedSource: (id: number | null) => void;

  carried: Carried | null;
  forgetCarried: () => void;

  greeted: number[];
  greet: (id: number) => void;

  unveiled: number[];
  unveil: (id: number) => void;

  visits: Record<number, Visit>;
  visit: (id: number) => void;

  tour: { isOver: boolean; known: Step[] };
  startTour: () => void;
  learnStep: (step: Step) => void;
  endTour: () => void;
};

const withStep = (tour: ExplorerState["tour"], step: Step) => ({
  ...tour,
  known: [...tour.known, step],
});

export const useExplorerStore = create<ExplorerState>()(
  persist(
    (set) => ({
      selectedSourceId: null,
      setSelectedSource: (id) => set({ selectedSourceId: id }),

      carried: null,
      forgetCarried: () => set({ carried: null }),

      greeted: [],
      greet: (id) => set(({ greeted }) => ({ greeted: [...greeted, id] })),

      unveiled: [],
      unveil: (id) =>
        set(({ unveiled }) => (unveiled.includes(id) ? {} : { unveiled: [...unveiled, id] })),

      visits: {},
      visit: (id) =>
        set(({ visits }) => ({ visits: { ...visits, [id]: nextVisit(visits[id], Date.now()) } })),

      tour: { isOver: false, known: [] },
      startTour: () => set({ tour: { isOver: false, known: [] } }),
      learnStep: (step) =>
        set(({ tour }) => (tour.known.includes(step) ? {} : { tour: withStep(tour, step) })),
      endTour: () => set(({ tour }) => ({ tour: { ...tour, isOver: true } })),
    }),
    {
      name: "dittosaur:ui",
      storage: uiStorage,
      version: 6,
      migrate: migrateUiState,
      partialize: ({ selectedSourceId, carried, greeted, unveiled, visits, tour }) => ({
        selectedSourceId,
        carried,
        greeted,
        unveiled,
        visits,
        tour,
      }),
    },
  ),
);
