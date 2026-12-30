import { afterEach, describe, expect, it, vi } from "vitest";
import { migrateUiState } from "@/lib/store";
import { sinceText } from "@/lib/time";
import { nextVisit, noteVisit } from "@/lib/visits";

const ref = { assetId: 1, relPath: "icons/a.svg", name: "a.svg", size: 10, usageCount: 0 };
const merge = { id: "m", kind: "merge-exact", createdAt: 1, hashKey: "h", keep: ref, drop: [ref] };
const review = { id: "r", kind: "review-group", createdAt: 1, assetRefs: [ref] };

describe("saved UI state from older versions", () => {
  it("keeps the project and the merges from the old cleanup plan", () => {
    const draftPlan = { id: "p", name: "Plan", sourceId: 4, actions: [review, merge] };
    const saved = { selectedSourceId: 4, imagesView: "match", cartIds: [4], draftPlan };
    expect(migrateUiState(saved)).toEqual({
      selectedSourceId: 4,
      carried: { sourceId: 4, merges: [{ hash: "h", keep: "icons/a.svg" }] },
    });
  });

  it("drops a malformed plan without losing the project", () => {
    expect(migrateUiState({ selectedSourceId: 4, draftPlan: { id: "p" } })).toEqual({
      selectedSourceId: 4,
      carried: null,
    });
  });

  it("starts empty when nothing was saved", () => {
    expect(migrateUiState(undefined)).toEqual({ selectedSourceId: null, carried: null });
  });

  it("keeps the project chosen in Pigmento", async () => {
    const saved = JSON.stringify({ state: { selectedSourceId: 7 }, version: 6 });
    const kept = new Map([["pigmento:ui", saved]]);
    const localStorage = {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => kept.set(key, value),
      removeItem: (key: string) => kept.delete(key),
    };
    vi.stubGlobal("window", { localStorage });
    vi.resetModules();
    const { useExplorerStore } = await import("@/lib/store");
    expect(useExplorerStore.getState().selectedSourceId).toBe(7);
    expect([...kept.keys()]).toEqual(["dittosaur:ui"]);
    vi.unstubAllGlobals();
  });

  it("remembers each project whose colours were shown, once", async () => {
    vi.stubGlobal("window", { localStorage: { getItem: () => null, setItem: () => {} } });
    vi.resetModules();
    const { useExplorerStore } = await import("@/lib/store");
    const { unveil } = useExplorerStore.getState();
    unveil(4);
    unveil(4);
    unveil(7);
    expect(useExplorerStore.getState().unveiled).toEqual([4, 7]);
    vi.unstubAllGlobals();
  });

  it("keeps the place in the tour, and starts over on request", async () => {
    vi.stubGlobal("window", { localStorage: { getItem: () => null, setItem: () => {} } });
    vi.resetModules();
    const { useExplorerStore } = await import("@/lib/store");
    const { learnStep, endTour, startTour } = useExplorerStore.getState();
    learnStep("paste");
    learnStep("paste");
    expect(useExplorerStore.getState().tour).toEqual({ isOver: false, known: ["paste"] });
    endTour();
    expect(useExplorerStore.getState().tour.isOver).toBe(true);
    startTour();
    expect(useExplorerStore.getState().tour).toEqual({ isOver: false, known: [] });
    vi.unstubAllGlobals();
  });
});

describe("the last visit", () => {
  afterEach(() => void vi.unstubAllGlobals());

  const at = (day: number, hour: number) => new Date(2026, 11, day, hour).getTime();

  it("stays the same all day, so a reload doesn't empty the list of new images", () => {
    const first = nextVisit(undefined, at(28, 9));
    const later = nextVisit(first, at(28, 17));
    expect(later).toEqual({ since: at(28, 9), at: at(28, 17) });
    expect(nextVisit(later, at(30, 8)).since).toBe(at(28, 17));
  });

  it("starts only once the project is up to date, and keeps what another tab noted", () => {
    const saved = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => saved.set(key, value),
    });
    expect(noteVisit(1, false)).toBeNull();
    expect(saved.size).toBe(0);
    const since = noteVisit(1, true);
    expect(noteVisit(2, true)).not.toBeNull();
    expect(noteVisit(1, false)).toBe(since);
    expect(Object.keys(JSON.parse([...saved.values()][0] ?? ""))).toEqual(["1", "2"]);
  });

  it("is called by the day it was", () => {
    const now = at(30, 9);
    expect(sinceText(at(30, 1), now)).toBe("today");
    expect(sinceText(at(29, 23), now)).toBe("since yesterday");
    expect(sinceText(at(28, 23), now)).toBe("since Monday");
    expect(sinceText(at(3, 9), now)).toBe("since 3 December");
  });
});
