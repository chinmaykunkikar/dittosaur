import { describe, expect, it } from "vitest";
import { popFor } from "@/components/search/useBeside";
import type { StockImage } from "@/lib/db/queries/stock";
import type { Near, PictureMatch } from "@/lib/match/find";
import { hangFrom, type Placement, placeBeside, placeUnder } from "@/lib/search/beside";
import { buildStock, buildStocks, type Item, type Meaning, search } from "@/lib/search/stock";
import type { Scene } from "@/lib/search/useSearch";
import {
  type Context,
  copiesOf,
  filterOn,
  layOut,
  MANY,
  textIn,
  type View,
} from "@/lib/search/views";
import { maybeText, similarText, specsText, usesText } from "@/lib/search/wording";

let nextId = 1;
function image(path: string, more: Partial<StockImage> = {}): StockImage {
  const id = nextId++;
  const rest = {
    written: null,
    size: 10,
    width: 24,
    height: 24,
    uses: 1,
    maybe: 0,
    pale: false,
    across: id,
    down: 0,
    apart: false,
  };
  const kind = "icon" as const;
  return { id, path, kind, hash: `hash-${id}`, ...rest, ...more };
}

function contextOf(images: StockImage[], meanings: Meaning[] = []): Context {
  return { stocks: buildStocks(images), meanings, columns: 8, project: "repo" };
}

const names = (items: { name: string }[]) => items.map((i) => i.name);
const searchNames = (text: string, among: Item[]) => {
  const { whole, starts } = search(text, among, []);
  return [...whole, ...starts];
};

describe("searching by name", () => {
  const { items } = buildStock([
    image("icons/arrow-left-circle.svg"),
    image("icons/arrow-left.svg"),
    image("icons/left-arrow-big.svg"),
    image("icons/सेटिंग्स.svg"),
    image("icons/Überprüfung.svg"),
    image("icons/shoppingCart.svg"),
  ]);

  it("puts the closest name first", () => {
    expect(names(searchNames("arrow left", items))).toEqual([
      "arrow-left.svg",
      "arrow-left-circle.svg",
      "left-arrow-big.svg",
    ]);
  });

  it("finds a name from a path, a part of a word, any script, and without its accents", () => {
    expect(names(searchNames("src/icons/arrow-left.svg", items))[0]).toBe("arrow-left.svg");
    expect(names(searchNames("cart", items))).toEqual(["shoppingCart.svg"]);
    expect(names(searchNames("सेटिंग्स", items))).toEqual(["सेटिंग्स.svg"]);
    expect(names(searchNames("uberprufung", items))).toEqual(["Überprüfung.svg"]);
  });

  it("finds a file by another word for the same thing", () => {
    const { items: bins } = buildStock([image("trash.svg"), image("cloud.svg")]);
    const meanings: Meaning[] = [[["trash"], ["garbage", "bin", "delete"]]];
    expect(names(search("bin", bins, meanings).alike)).toEqual(["trash.svg"]);
  });

  it("reads the name out of a component", () => {
    const { items: bells } = buildStock([image("bell.svg"), image("bell-off.svg")]);
    for (const text of ["<Bell />", "<Bell size={16}>", "BellIcon", "bell icon"]) {
      expect([text, names(searchNames(text, bells))[0]]).toEqual([text, "bell.svg"]);
    }
  });

  it("joins words that were typed together, but never across the middle of two words", () => {
    const { items: icons } = buildStock([image("arrow-left.svg"), image("status-error.svg")]);
    expect(names(searchNames("arrowleft", icons))).toEqual(["arrow-left.svg"]);
    expect(names(searchNames("arrowl", icons))).toEqual(["arrow-left.svg"]);
    const user = search("user", icons, []);
    expect([...user.whole, ...user.starts, ...user.inside]).toEqual([]);
  });

  it("corrects the spelling only when nothing else fits", () => {
    const { items: icons } = buildStock([
      image("trash.svg"),
      image("notification-bell.svg"),
      image("google-sheets.svg"),
      image("bells.svg"),
    ]);
    expect(search("trahs", icons, [])).toMatchObject({ spelled: "trash" });
    expect(names(search("notifcation", icons, []).whole)).toEqual(["notification-bell.svg"]);
    expect(names(search("gsheets", icons, []).whole)).toEqual(["google-sheets.svg"]);
    expect(search("bell", icons, [])).toMatchObject({ spelled: null });
    expect(search("xyzzy", icons, [])).toMatchObject({ spelled: null, whole: [], alike: [] });
  });
});

describe("what a search shows", () => {
  const meanings: Meaning[] = [[["trash"], ["bin", "delete"]]];
  const context = contextOf(
    [image("trash.svg"), image("binary.svg"), image("refresh.svg")],
    meanings,
  );
  const shown = (text: string) => {
    const { title, groups, first, count } = layOut({ type: "search", text }, "icon", context);
    const found = groups?.map((g) => [g.title, ...names(g.items)]);
    return { title, found, first: first?.name ?? null, count };
  };

  it("puts the same thing by another name before names that only start alike", () => {
    expect(shown("bin")).toEqual({
      title: "No file is named “bin”",
      found: [
        ["Similar meaning", "trash.svg"],
        ["Starts with “bin”", "binary.svg"],
      ],
      first: "trash.svg",
      count: 2,
    });
  });

  it("says so when it corrected the spelling", () => {
    expect(shown("trahs")).toMatchObject({
      title: "No file is named “trahs”. Did you mean “trash”?",
      found: [["", "trash.svg"]],
      first: "trash.svg",
    });
  });

  it("offers a name with the letters inside a word, without choosing it", () => {
    expect(shown("fresh")).toEqual({
      title: "No file is named “fresh”",
      found: [["“fresh” inside another word", "refresh.svg"]],
      first: null,
      count: 1,
    });
  });
});

describe("a prefix that most files share", () => {
  const shared = Array.from({ length: 12 }, (_, i) =>
    image(`icons/kg-thing-${"abcdefghijkl"[i]}x.svg`),
  );
  const meanings: Meaning[] = [[["trash"], ["bin"]]];

  it("doesn’t hide a file from a search for another word for it", () => {
    const { items } = buildStock([...shared, image("icons/kg-trash.svg")]);
    expect(names(search("bin", items, meanings).alike)).toEqual(["kg-trash.svg"]);
  });

  it("still counts as a word when only a few files have it", () => {
    const { items } = buildStock([image("icons/kg-trash.svg"), image("icons/trash.svg")]);
    expect(names(search("bin", items, meanings).alike)).toEqual(["trash.svg"]);
  });
});

describe("laying out a view", () => {
  it("shows a file once even when it belongs to two groups", () => {
    const context = contextOf([
      image("a/gear.svg", { hash: "same" }),
      image("b/gear.svg", { hash: "same" }),
      image("b/gear-outline.svg"),
    ]);
    const [item] = context.stocks.icon.items;
    if (!item) throw new Error("expected an item");
    const laid = layOut({ type: "pick", item, near: [] }, "icon", context);
    expect(laid.groups?.map((g) => [g.title, g.items.map((i) => i.path)])).toEqual([
      ["Exact copies", ["b/gear.svg"]],
      ["Other sizes and styles", ["b/gear-outline.svg"]],
    ]);
  });

  it("says how many it left out when there are too many copies", () => {
    const context = contextOf(
      Array.from({ length: 300 }, (_, i) => image(`app-${i}/index.svg`, { hash: "same" })),
    );
    const [item] = context.stocks.icon.items;
    if (!item) throw new Error("expected an item");
    const laid = layOut({ type: "pick", item, near: [] }, "icon", context);
    expect(laid.groups).toHaveLength(1);
    expect(laid.groups?.[0]).toMatchObject({ total: 299, count: `${MANY} of 299` });
  });

  it("keeps a long list on the grid instead of opening tiles", () => {
    const context = contextOf(Array.from({ length: MANY + 1 }, (_, i) => image(`arrow-${i}.svg`)));
    const laid = layOut({ type: "search", text: "arrow" }, "icon", context);
    expect(laid.groups).toBeNull();
    expect(laid.keep?.size).toBe(MANY + 1);
  });

  it("leads with the matched file, or offers the nearest shapes when nothing matched", () => {
    const context = contextOf([image("home.svg"), image("cloud.svg")]);
    const [home, cloud] = context.stocks.icon.items;
    if (!home || !cloud) throw new Error("expected two items");
    const match: PictureMatch = {
      of: "icon",
      kind: "near",
      lead: home.id,
      idea: null,
      recoloured: false,
      near: [
        [home.id, 0.08],
        [cloud.id, 0.5],
      ],
      named: [],
      related: [],
      pale: false,
      width: 24,
      height: 24,
      place: null,
      part: null,
      isCutOff: false,
    };
    const picture = { url: "blob:x", name: null };
    const found = layOut({ type: "check", check: { picture, match } }, "icon", context);
    expect(found.first).toBe(home);
    expect(found.groups?.[0]).toMatchObject({ title: "In repo", items: [home] });

    const unsure = { picture, match: { ...match, kind: "none" as const, lead: null } };
    const missed = layOut({ type: "check", check: unsure }, "icon", context);
    expect(missed.first).toBeNull();
    expect(missed.groups?.[0]).toMatchObject({ title: "Nearest shapes", items: [home, cloud] });
  });
});

describe("icons and pictures", () => {
  const context = contextOf([
    image("hero.svg"),
    image("hero.png", { kind: "picture" }),
    image("hero-mobile.png", { kind: "picture" }),
  ]);
  const [hero, mobile] = context.stocks.picture.items;

  it("searches one kind and says how many the other has", () => {
    const laid = layOut({ type: "search", text: "hero" }, "icon", context);
    expect(laid.groups?.flatMap((g) => names(g.items))).toEqual(["hero.svg"]);
    expect(laid.found).toEqual({ icon: 1, picture: 2 });
  });

  it("keeps a picture's look-alikes and names among pictures", () => {
    if (!hero || !mobile) throw new Error("expected two pictures");
    const view = { type: "pick" as const, item: hero, near: [[mobile.id, 0.2]] as Near };
    const laid = layOut(view, "picture", context);
    expect(laid.groups?.map((g) => [g.title, names(g.items)])).toEqual([
      ["Look-alikes", ["hero-mobile.png"]],
    ]);
  });
});

describe("uses", () => {
  it("keeps an image that might be used out of the unreferenced ones", () => {
    const { unused } = buildStock([
      image("used.svg"),
      image("maybe.svg", { uses: 0, maybe: 2 }),
      image("quiet.svg", { uses: 0 }),
    ]);
    expect(names(unused)).toEqual(["quiet.svg"]);
  });

  it("says how sure it is", () => {
    expect(usesText({ uses: 1200, maybe: 4 })).toBe("1,200 uses");
    expect(usesText({ uses: 0, maybe: 4 })).toBe("might be used");
    expect(usesText({ uses: 0, maybe: 0 })).toBe("no reference found");
    expect(maybeText({ uses: 0, maybe: 1 })).toBe("Might be used in 1 place");
    expect(maybeText({ uses: 3, maybe: 2 })).toBe("Might be used in 2 more places");
    expect(maybeText({ uses: 3, maybe: 50 })).toBe("Might be used in 50+ more places");
  });
});

describe("what a file is", () => {
  it("names the format, the dimensions and the file size", () => {
    const file = { name: "arrow.left.svg", width: 24, height: 18, size: 412 };
    expect(specsText(file)).toBe("SVG, 24 × 18, 412 B");
    expect(specsText({ ...file, name: "hero.jpeg", size: 2048 })).toBe("JPEG, 24 × 18, 2.0 KB");
  });

  it("leaves out dimensions it doesn't know", () => {
    expect(specsText({ name: "odd.svg", width: null, height: 24, size: 90 })).toBe("SVG, 90 B");
  });
});

describe("duplicates still to settle", () => {
  it("leaves out copies that are separate on purpose, until another one turns up", () => {
    const apart = [
      image("a/home.svg", { hash: "same", apart: true }),
      image("b/home.svg", { hash: "same", apart: true }),
    ];
    const other = [image("a/bell.svg", { hash: "bell" }), image("b/bell.svg", { hash: "bell" })];
    const settled = buildStock([...apart, ...other, image("one.svg")]);
    expect(names(settled.repeated)).toEqual(["bell.svg", "bell.svg"]);
    const added = buildStock([...apart, image("c/home.svg", { hash: "same" })]);
    expect(added.repeated).toHaveLength(3);
  });

  it("finds no copies of a file that was loaded again", () => {
    const images = [image("only.svg")];
    const [open] = buildStock(images).items;
    if (!open) throw new Error("expected an item");
    expect(copiesOf(open, buildStock(images))).toEqual([]);
  });
});

describe("details beside an icon", () => {
  const area = { left: 0, top: 150, right: 1440, bottom: 850 };
  const boxAt = (x: number, y: number) => ({
    left: x - 50,
    top: y - 50,
    right: x + 50,
    bottom: y + 50,
  });
  const spans = ({ left, width }: Placement) => [left, left + width];

  it("never covers the icon and stays inside the wall", () => {
    for (const width of [660, 800, 1280, 2000]) {
      for (let x = 50; x < width; x += 45) {
        for (let y = 200; y < 850; y += 45) {
          const icon = boxAt(x, y);
          const placed = placeBeside(icon, { ...area, right: width });
          const [left, right] = spans(placed) as [number, number];
          const isAside = left >= icon.right || right <= icon.left;
          const isUnder = placed.top !== null && placed.top >= icon.bottom;
          const isOver = placed.bottom !== null && placed.bottom <= icon.top;
          expect(isAside || isUnder || isOver).toBe(true);
          expect(left).toBeGreaterThanOrEqual(0);
          expect(right).toBeLessThanOrEqual(width);
          const lowest = placed.top === null ? placed.bottom : placed.top + placed.most;
          expect(lowest).toBeLessThanOrEqual(area.bottom);
        }
      }
    }
  });

  it("keeps the same end fixed while the wall scrolls", () => {
    const low = placeBeside(boxAt(300, 700), area);
    expect(low.bottom).not.toBeNull();
    expect(placeBeside(boxAt(300, 220), area, low).bottom).not.toBeNull();
  });

  it("goes under a search result, so the rest of its row stays in view", () => {
    const tile = boxAt(300, 300);
    expect(placeUnder(tile, area).top).toBeGreaterThan(tile.bottom);
  });

  it("hangs a list from its button without leaving the page", () => {
    const button = { left: 300, top: 60, right: 380, bottom: 100 };
    expect(hangFrom(button, { ...area, right: 390 })).toMatchObject({ top: 108, width: 366 });
  });
});

describe("an icon opened on the wall", () => {
  const context = contextOf([
    image("icons/heart.svg", { hash: "same" }),
    image("shop/heart.svg", { hash: "same" }),
    image("icons/star.svg", { uses: 0 }),
  ]);
  const [heart] = context.stocks.icon.items as [Item];
  const opened = { type: "pick" as const, item: heart, near: null, onWall: true };

  it("covers and fades nothing, and still knows what is similar", () => {
    const laid = layOut(opened, "icon", context);
    expect(laid).toMatchObject({ keep: null, groups: null, first: heart });
    expect(similarText(1, laid.similar ?? [], "icon")).toBe("Show 1 exact copy");
  });

  it("keeps the marked icons of the list it was opened from", () => {
    const laid = layOut(opened, "icon", context, { type: "filter", key: "copies" });
    expect(laid.keep?.size).toBe(2);
  });

  it("leaves the filter and the search text in the header", () => {
    const search = { type: "search" as const, text: "heart", within: "copies" as const };
    expect(filterOn([{ type: "filter", key: "unused" }, opened])).toBe("unused");
    expect(filterOn([search, opened])).toBe("copies");
    expect(textIn([search, opened])).toBe("heart");
    expect(textIn([search, { ...opened, onWall: false }])).toBe("");
  });
});

describe("what opens beside the wall", () => {
  const context = contextOf([
    image("icons/bell.svg", { hash: "same" }),
    image("shop/bell.svg", { hash: "same" }),
  ]);
  const [bell] = context.stocks.icon.items as [Item];
  const none = { peeked: null, shut: null };
  const sceneOf = (view: View): Scene => {
    const laid = layOut(view, "icon", context);
    return { tab: "icon", kind: "icon", trail: [view], view, laid, chosen: laid.first, inks: null };
  };

  it("opens an icon on the wall, and a list until it is closed", () => {
    const picked = { type: "pick" as const, item: bell, near: null, onWall: true };
    const list = { type: "filter" as const, key: "copies" as const };
    expect(popFor(sceneOf(picked), none, false)).toMatchObject({ way: "wall", item: bell });
    expect(popFor(sceneOf(list), none, false)?.way).toBe("list");
    expect(popFor(sceneOf(list), { ...none, shut: list }, false)).toBeNull();
  });

  it("opens a search result only when it was asked for", () => {
    const search = { type: "search" as const, text: "bell" };
    expect(popFor(sceneOf(search), none, false)).toBeNull();
    expect(popFor(sceneOf(search), { ...none, peeked: search }, false)?.way).toBe("tile");
  });

  it("puts the answer in a sheet on a phone and above the tiles elsewhere", () => {
    const similar = { type: "pick" as const, item: bell, near: null };
    expect(popFor(sceneOf(similar), none, true)?.way).toBe("answer");
    expect(popFor(sceneOf(similar), none, false)).toBeNull();
  });
});
