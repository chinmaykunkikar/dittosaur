import { describe, expect, it } from "vitest";
import { buildStocks } from "@/lib/search/stock";
import type { Scene } from "@/lib/search/useSearch";
import { placeNote } from "@/lib/tour/place";
import { isOnScreen, nextStep, noteFor, seenIn, stepsFor } from "@/lib/tour/steps";

const room = { width: 1280, height: 800 };
const note = { width: 340, height: 160 };
const sceneOf = (view: object, more: object = {}) =>
  ({ kind: "icon", view, laid: { groups: null }, chosen: null, inks: null, ...more }) as Scene;

const home = sceneOf({ type: "all" });
const answer = { type: "check", check: {} };
const inks = { mine: {}, theirs: {} };

describe("the steps of the tour", () => {
  it("leaves out duplicates when there are none", () => {
    expect(stepsFor(3)).toEqual(["paste", "answer", "icon", "copies"]);
    expect(stepsFor(0)).toEqual(["paste", "answer", "icon"]);
  });

  it("goes on by what the visitor does", () => {
    const steps = stepsFor(3);
    const onWall = sceneOf({ type: "pick", onWall: true });
    const copies = sceneOf({ type: "filter", key: "copies" });
    for (const [i, scene] of [sceneOf(answer), home, onWall, copies].entries()) {
      const known = steps.slice(0, i);
      expect(nextStep(steps, known)).toBe(steps[i]);
      expect(seenIn(scene, known)).toBe(steps[i]);
    }
    expect(nextStep(steps, steps)).toBeNull();
  });

  it("doesn't count the answer as read before one was asked for", () => {
    expect(seenIn(home, [])).toBeNull();
    expect(seenIn(home, ["paste"])).toBe("answer");
    expect(seenIn(sceneOf({ type: "filter", key: "unused" }), [])).toBeNull();
  });
});

const desktop = { isPhone: false, isAnswerOpen: true };
const phone = { isPhone: true, isAnswerOpen: true };

describe("when a note may show", () => {
  it("waits for the wall with every icon", () => {
    expect(isOnScreen("paste", home, desktop)).toBe(true);
    expect(isOnScreen("icon", sceneOf({ type: "search", text: "bell" }), desktop)).toBe(false);
    expect(isOnScreen("copies", { ...home, kind: "picture" }, desktop)).toBe(false);
  });

  it("explains the colours only when they are on screen", () => {
    const chosen = { id: 1 };
    const groups = [{ items: [chosen] }];
    expect(isOnScreen("answer", sceneOf(answer), desktop)).toBe(false);
    const matched = sceneOf(answer, { inks, chosen });
    expect(isOnScreen("answer", matched, phone)).toBe(true);
    expect(isOnScreen("answer", matched, { isPhone: true, isAnswerOpen: false })).toBe(false);
    const nearest = sceneOf(answer, { inks, laid: { groups } });
    expect(isOnScreen("answer", nearest, desktop)).toBe(true);
    expect(isOnScreen("answer", nearest, phone)).toBe(false);
  });
});

describe("what the answer teaches", () => {
  const images = ["icons/product.svg", "icons/thumb.svg"].map((path, i) => ({
    id: i + 1,
    path,
    kind: "icon" as const,
    hash: path,
    written: null,
    size: 10,
    width: 24,
    height: 24,
    uses: 1,
    maybe: 0,
    pale: false,
    across: i,
    down: 0,
    apart: false,
    seenAt: 0,
    shows: [],
  }));
  const context = { stocks: buildStocks(images), meanings: [], columns: 8, project: "repo" };
  const [first, other] = context.stocks.icon.items;
  const bodyFor = (kind: string, chosen = first, name = "Star") => {
    const check = { picture: { name }, match: { kind } };
    const scene = sceneOf({ type: "check", check }, { chosen, laid: { first } });
    return noteFor("answer", { scene, context, copies: 0, isPhone: false }).body;
  };

  it("names the file only when it is the star and its name hides it", () => {
    expect(bodyFor("same")).toContain("it’s called product.svg");
    expect(bodyFor("none")).not.toContain("called");
    expect(bodyFor("same", other)).not.toContain("called");
    expect(bodyFor("same", first, "Gear")).not.toContain("called");
  });
});

describe("where a note goes", () => {
  it("sits above a wide target, at its left end", () => {
    const line = { left: 0, top: 752, right: 1280, bottom: 800 };
    expect(placeNote(line, note, room, { side: "above", fromStart: true })).toEqual({
      left: 12,
      top: 578,
      arrow: 44,
    });
  });

  it("points at a small target near the edge without leaving the window", () => {
    const button = { left: 1190, top: 56, right: 1270, bottom: 103 };
    const { left, top, arrow } = placeNote(button, note, room, { side: "below" });
    expect([left, top]).toEqual([928, 117]);
    expect(left + arrow).toBe(1230);
  });

  it("stands beside an icon and never over it", () => {
    const icon = { left: 500, top: 700, right: 580, bottom: 780 };
    const { left, top, arrow } = placeNote(icon, note, room, { side: "right" });
    expect(left).toBe(594);
    expect(top + note.height).toBeLessThanOrEqual(room.height - 12);
    expect(top + arrow).toBe(740);
  });

  it("stands left of the panel and points into it", () => {
    const start = { left: 900, top: 150, right: 1256, bottom: 450 };
    const { left, top, arrow } = placeNote(start, note, room, { side: "left" });
    expect(left + note.width).toBe(886);
    expect(top + arrow).toBe(300);
  });
});
