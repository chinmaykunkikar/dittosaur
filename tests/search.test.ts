import { describe, expect, it } from "vitest";
import { detailsOf, sheetOf } from "@/components/search/useDetails";
import type { StockImage } from "@/lib/db/queries/stock";
import type { Near, PictureMatch } from "@/lib/match/find";
import {
  buildStock,
  buildStocks,
  type Item,
  type Meaning,
  search,
  withFresh,
} from "@/lib/search/stock";
import type { Scene } from "@/lib/search/useSearch";
import {
  type Context,
  copiesOf,
  filterOn,
  layOut,
  MANY,
  similarTo,
  textIn,
  twinOf,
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
    seenAt: 0,
    shows: [],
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
    const meanings: Meaning[] = [[["trash"], ["garbage", "bin", "delete"], "trash"]];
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
  const meanings: Meaning[] = [[["trash"], ["bin", "delete"], "trash"]];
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

describe("a file whose name doesn’t say what it shows", () => {
  const meanings: Meaning[] = [
    [["paperclip"], ["attachment"], "paperclip"],
    [["dock"], ["attachment"], "dock"],
    [["star"], ["favourite"], "star"],
    [["letter"], ["bold"], "letter b"],
    [["letter"], ["north"], "letter n"],
  ];
  const { items } = buildStock([
    image("card-file.svg", { shows: ["paperclip", "dock"] }),
    image("panel.svg", { shows: ["drawer", "dock"] }),
    image("card-product.svg", { shows: ["star"] }),
    image("star.svg", { shows: [] }),
    image("kg-strong.svg", { shows: ["letter b"] }),
  ]);

  it("is found by what it is drawn like", () => {
    expect(names(search("paperclip", items, meanings).alike)).toEqual(["card-file.svg"]);
  });

  it("comes after the files that have the name", () => {
    const found = search("star", items, meanings);
    expect(names(found.whole)).toEqual(["star.svg"]);
    expect(names(found.alike)).toEqual(["card-product.svg"]);
  });

  it("keeps the tags of two drawings with the same words apart", () => {
    expect(names(search("letter", items, meanings).alike)).toEqual(["kg-strong.svg"]);
    expect(names(search("bold", items, meanings).alike)).toEqual(["kg-strong.svg"]);
    expect(names(search("north", items, meanings).alike)).toEqual([]);
  });

  it("goes by another word only for the drawing it is closest to", () => {
    expect(names(search("attachment", items, meanings).alike)).toEqual(["card-file.svg"]);
  });
});

describe("a prefix that most files share", () => {
  const shared = Array.from({ length: 12 }, (_, i) =>
    image(`icons/kg-thing-${"abcdefghijkl"[i]}x.svg`),
  );
  const meanings: Meaning[] = [[["trash"], ["bin"], "trash"]];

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
    expect(similarText(1, similarTo(heart, [], context.stocks.icon), "icon")).toBe(
      "Show 1 exact copy",
    );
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

describe("what the panel shows", () => {
  const context = contextOf([
    image("icons/bell.svg", { hash: "same" }),
    image("shop/bell.svg", { hash: "same" }),
  ]);
  const [bell] = context.stocks.icon.items as [Item];
  const none = { peeked: null, shut: null };
  const detailsFor = (view: View) => {
    const laid = layOut(view, "icon", context);
    const scene = { tab: "icon", kind: "icon", trail: [view], view, laid, chosen: laid.first };
    return detailsOf({ ...scene, inks: null } as Scene);
  };
  const picked: View = { type: "pick", item: bell, near: null, onWall: true };
  const similar: View = { type: "pick", item: bell, near: null };
  const list: View = { type: "filter", key: "copies" };
  const typed: View = { type: "search", text: "bell" };

  it("always has something in it", () => {
    expect(detailsFor({ type: "all" }).way).toBe("start");
    expect(detailsFor({ type: "search", text: "zebra" }).way).toBe("start");
    expect(detailsFor(picked)).toMatchObject({ way: "wall", item: bell });
    expect(detailsFor(typed)).toMatchObject({ way: "tile", item: bell });
    expect(detailsFor(list).way).toBe("list");
    expect(detailsFor(similar).way).toBe("answer");
  });

  it("covers a phone only with what was asked for, until it is closed", () => {
    expect(sheetOf(detailsFor({ type: "all" }), none)).toBeNull();
    expect(sheetOf(detailsFor(typed), none)).toBeNull();
    expect(sheetOf(detailsFor(typed), { ...none, peeked: typed })?.way).toBe("tile");
    for (const view of [picked, list, similar]) {
      expect(sheetOf(detailsFor(view), none)).not.toBeNull();
    }
    expect(sheetOf(detailsFor(list), { ...none, shut: list })).toBeNull();
    expect(sheetOf(detailsFor(similar), { ...none, shut: { ...similar } })).toBeNull();
  });
});

describe("what is new since the last visit", () => {
  const images = [
    image("a/bell.svg", { hash: "same", seenAt: 20 }),
    image("icons/bell.svg", { hash: "same" }),
    image("icons/cog.svg"),
    image("icons/moon.svg", { seenAt: 30 }),
    image("icons/gear.svg", { seenAt: 20 }),
    image("shop/bell.svg", { hash: "same", seenAt: 10 }),
    image("photos/team.png", { kind: "picture", seenAt: 30 }),
  ];
  const stocks = withFresh(buildStocks(images), 5);
  const named = (name: string) => stocks.icon.items.find((i) => i.name === name) as Item;

  it("puts copies of what was there first, then the latest, and keeps pictures apart", () => {
    expect(stocks.icon.fresh.map(({ path }) => path)).toEqual([
      "a/bell.svg",
      "shop/bell.svg",
      "icons/moon.svg",
      "icons/gear.svg",
    ]);
    expect(names(stocks.picture.fresh)).toEqual(["team.png"]);
    expect(withFresh(stocks, 30).icon.fresh).toEqual([]);
  });

  it("names the image a new one repeats or looks like, and nothing when it is the first", () => {
    for (const copy of stocks.icon.fresh.slice(0, 2)) {
      expect(twinOf(copy, [], stocks.icon)?.path).toBe("icons/bell.svg");
    }
    const cog = named("cog.svg");
    expect(twinOf(named("gear.svg"), [[cog.id, 0.05]], stocks.icon)).toBe(cog);
    expect(twinOf(named("moon.svg"), [[cog.id, 0.9]], stocks.icon)).toBeNull();
  });
});
