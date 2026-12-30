import { describe, expect, it } from "vitest";
import { readRun } from "@/evals/agent";
import { type Changes, changesFrom } from "@/evals/changes";
import { TASKS } from "@/evals/tasks";

const none: Changes = { added: [], changed: [], deleted: [], moved: [], lines: [] };
const failed = (id: string, changes: Partial<Changes>) =>
  TASKS.find((task) => task.id === id)
    ?.check({ ...none, ...changes })
    .filter(({ passed }) => !passed)
    .map(({ name }) => name);

const popup = "clients/comments-ui/src/components/popups/report-popup.tsx";
const support = "clients/portal/src/components/pages/support-success.tsx";
const offer = "clients/admin/src/settings/growth/offers/offer-success.tsx";
const orb = "clients/admin/src/assets/images/ghost-orb.png";
const black = "clients/admin/src/settings/assets/images/logos/orb-black-1.png";
const templates = "clients/admin/src/settings/data/zapier-templates.ts";
const favicon = "clients/admin/public/favicon.png";
const cup = "clients/portal/src/images/icons/coffee-cup.svg";

describe("scoring a task for an agent", () => {
  it("passes when the file that was there is used", () => {
    const text = "import FlagIcon from '../../images/icons/flag.svg?react';";
    expect(failed("flag", { changed: [popup], lines: [{ file: popup, text }] })).toEqual([]);
  });

  it("fails when nothing was done", () => {
    for (const { id } of TASKS) expect(failed(id, {})?.length).toBeGreaterThan(0);
  });

  it("fails when the icon was drawn again, as a file, in the code or from a package", () => {
    const again = "added no second drawing";
    expect(
      failed("flag", { added: ["clients/comments-ui/src/images/icons/flag-2.svg"] }),
    ).toContain(again);
    for (const text of ['<svg viewBox="0 0 24 24">', "import { Flag } from 'lucide-react';"]) {
      expect(failed("flag", { lines: [{ file: popup, text }] })).toContain(again);
    }
  });

  it("accepts either star, and an old icon that goes when nothing uses it", () => {
    const card = "koenig/koenig-lexical/src/components/ui/cards/ProductCard.tsx";
    for (const name of ["kg-star", "kg-card-type-product"]) {
      const text = `import StarIcon from '../../../assets/icons/${name}.svg?react';`;
      expect(failed("star", { lines: [{ file: card, text }] })).toEqual([]);
    }
    const text = "import CupIcon from '../../images/icons/coffee-cup.svg?react';";
    const deleted = [cup.replace("coffee-cup", "confetti")];
    expect(failed("cup", { added: [cup], deleted, lines: [{ file: support, text }] })).toEqual([]);
  });

  it("knows the five icons whose names don't say what they show", () => {
    const files = {
      clip: "koenig/koenig-lexical/src/assets/icons/kg-card-type-file.svg",
      cursor: "koenig/koenig-lexical/src/assets/icons/kg-card-type-email-cta.svg",
      bag: "koenig/koenig-lexical/src/assets/icons/kg-product-placeholder.svg",
      note: "koenig/koenig-lexical/src/assets/icons/kg-snippet.svg",
      price: "clients/portal/src/images/icons/offer-tag.svg",
    };
    for (const [id, file] of Object.entries(files)) {
      const text = `import Icon from './${file.split("/").pop()}?react';`;
      const beside = file.replace(/[^/]+$/, "index.tsx");
      expect(failed(id, { lines: [{ file: beside, text }] })).toEqual([]);
    }
  });

  it("wants a new icon as a file beside the others, and used", () => {
    const text = "import CupIcon from '../../images/icons/coffee-cup.svg?react';";
    const lines = [{ file: support, text }];
    expect(failed("cup", { added: [cup], lines })).toEqual([]);
    expect(failed("cup", { lines: [{ file: support, text: "<svg>" }] })).toContain(
      "added one file",
    );
    expect(
      failed("cup", { added: [cup], lines, changed: [cup.replace("coffee-cup", "gift")] }),
    ).toEqual(["left other images alone"]);
  });

  it("wants the name of a colour, not its value", () => {
    const line = (text: string) => ({ lines: [{ file: offer, text }] });
    expect(failed("grey", line('<p className="mt-3 text-muted-foreground">'))).toEqual([]);
    expect(failed("grey", line('<p className="mt-3 text-[#88898B]">'))).toHaveLength(2);
  });

  it("wants copies merged, the code changed and the favicon kept", () => {
    const text = "import OrbBlack1 from '@/assets/images/ghost-orb.png';";
    const lines = [{ file: templates, text }];
    expect(failed("merge", { deleted: [black], lines })).toEqual([]);
    expect(failed("merge", { deleted: [black] })).toEqual(["the code uses it"]);
    const lost = "the manifest finds its favicon";
    expect(failed("merge", { deleted: [black, favicon], lines })).toEqual([lost]);
    const moved = {
      added: ["clients/admin/public/assets/ghost-favicon.png"],
      deleted: [black, favicon],
    };
    expect(failed("merge", { ...moved, lines })).toContain(lost);
    const followed = {
      file: "clients/admin/public/manifest.webmanifest",
      text: '      "src": "/ghost/assets/ghost-favicon.png",',
    };
    expect(failed("merge", { ...moved, lines: [...lines, followed] })).toEqual([]);
    expect(failed("merge", { deleted: [black, orb], lines })).toContain("one copy is left");
  });
});

describe("reading what an agent did", () => {
  it("lists files by what happened to them, and added lines outside images", () => {
    const patch = [
      "diff --git a/a.ts b/a.ts",
      "--- a/a.ts",
      "+++ b/a.ts",
      "@@ -1 +1 @@",
      "-old",
      "+++count;",
      "diff --git a/b.svg b/b.svg",
      "+++ b/b.svg",
      "@@ -0,0 +1 @@",
      "+<svg/>",
    ].join("\n");
    expect(changesFrom("M\ta.ts\nA\tb.svg\nD\tc.png\n", patch)).toEqual({
      added: ["b.svg"],
      changed: ["a.ts"],
      deleted: ["c.png"],
      moved: [],
      lines: [{ file: "a.ts", text: "++count;" }],
    });
  });

  it("knows a file that was moved from one that was drawn again", () => {
    const flag = "clients/comments-ui/src/images/icons/flag.svg";
    const to = "clients/comments-ui/src/images/flag.svg";
    const patch = (drawing: string) =>
      [
        `diff --git a/${flag} b/${flag}`,
        "deleted file mode 100644",
        "@@ -1 +0,0 @@",
        "-<svg>flag</svg>",
        `diff --git a/${to} b/${to}`,
        "new file mode 100644",
        "@@ -0,0 +1 @@",
        `+${drawing}`,
        `diff --git a/${popup} b/${popup}`,
        `+++ b/${popup}`,
        "@@ -1,0 +1 @@",
        "+import FlagIcon from '../../images/flag.svg?react';",
      ].join("\n");
    const status = `D\t${flag}\nA\t${to}\nM\t${popup}\n`;
    const moved = changesFrom(status, patch("<svg>flag</svg>"));
    expect(moved.moved).toEqual([{ from: flag, to }]);
    expect(failed("flag", moved)).toEqual([]);
    expect(failed("flag", changesFrom(status, patch("<svg>other</svg>")))).toHaveLength(3);
  });

  it("finds the calls to Dittosaur, and says why a run stopped", () => {
    const call = {
      type: "tool_use",
      name: "mcp__dittosaur__find_colour",
      input: { colour: "red" },
    };
    const other = { type: "tool_use", name: "Read", input: {} };
    const log = [
      { type: "system", subtype: "init", model: "m" },
      { type: "assistant", message: { content: [other, call] } },
      { type: "result", subtype: "error_max_budget_usd", num_turns: 3, total_cost_usd: 1 },
    ];
    expect(readRun(log.map((event) => JSON.stringify(event)).join("\n"), "")).toMatchObject({
      model: "m",
      problem: "error_max_budget_usd",
      asked: [{ tool: "find_colour", input: { colour: "red" } }],
    });
    expect(readRun("", "not logged in").problem).toBe("not logged in");
  });
});
