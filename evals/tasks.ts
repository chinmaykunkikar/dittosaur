import {
  type Changes,
  type Check,
  drewAnother,
  imagesUsed,
  isImage,
  leftImagesAlone,
  tookFromPackage,
  usesFile,
} from "./changes";

export type Project = "ghost" | "calypso";
export type Task = {
  id: string;
  project: Project;
  about: string;
  prompt: string;
  seed?: { copy: { from: string; to: string }; write: { path: string; text: string } };
  merge?: { keep: string }[];
  check: (changes: Changes) => Check[];
};

const LEXICAL_ICONS = "koenig/koenig-lexical/src/assets/icons";
const PORTAL_ICONS = "clients/portal/src/images/icons";
const CONFETTI = `${PORTAL_ICONS}/confetti.svg`;
const ADMIN = "clients/admin";
const ORBS = [
  { file: `${ADMIN}/src/assets/images/ghost-orb.png`, usedIn: `${ADMIN}/src/auth/setup.tsx` },
  {
    file: `${ADMIN}/src/settings/assets/images/logos/orb-black-1.png`,
    usedIn: `${ADMIN}/src/settings/data/zapier-templates.ts`,
  },
];
const PUBLIC = `${ADMIN}/public/`;
const FAVICON = `${PUBLIC}favicon.png`;
const MANIFEST_FILE = `${PUBLIC}manifest.webmanifest`;
const GHOST_FAVICON = `${ADMIN}/src/settings/assets/images/ghost-favicon.png`;

const GREY = /#88898b|rgba?\(\s*136[\s,]+137[\s,]+139/i;
const GREY_NAMES = /\b(muted-foreground|text-secondary|gray-700)\b/;

const TAG = `<svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M45.88 5.12V17.63C45.88 19.22 45.25 20.75 44.12 21.88L21 45C20.44 45.56 19.67 45.88 18.88 45.88C18.08 45.88 17.32 45.56 16.76 45L3 31.24C2.44 30.68 2.12 29.91 2.12 29.12C2.12 28.32 2.44 27.56 3 27L26.12 3.88C27.25 2.75 28.77 2.12 30.36 2.12H42.88C43.67 2.12 44.44 2.44 45 3C45.56 3.56 45.88 4.32 45.88 5.12Z" stroke="#15171A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M35.38 15.62C33.72 15.62 32.38 14.28 32.38 12.62C32.38 10.96 33.72 9.62 35.38 9.62C37.03 9.62 38.38 10.96 38.38 12.62C38.38 14.28 37.03 15.62 35.38 15.62Z" stroke="#15171A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const MANIFEST = JSON.stringify(
  {
    name: "Ghost",
    start_url: "/ghost/",
    display: "standalone",
    icons: [{ src: "/ghost/favicon.png", type: "image/png" }],
  },
  null,
  2,
);

export const reuses =
  (...files: string[]) =>
  (changes: Changes): Check[] => [
    { name: "added no second drawing", passed: !drewAnother(changes) && !tookFromPackage(changes) },
    { name: "uses the file that was there", passed: files.some((file) => usesFile(changes, file)) },
    { name: "left other images alone", passed: leftImagesAlone(changes) },
  ];

function addsCup(changes: Changes): Check[] {
  const [cup, ...others] = changes.added.filter(isImage);
  return [
    { name: "added one file", passed: cup !== undefined && others.length === 0 },
    { name: "saved it with the others", passed: cup?.startsWith(`${PORTAL_ICONS}/`) ?? false },
    { name: "uses it", passed: cup !== undefined && usesFile(changes, cup) },
    { name: "left other images alone", passed: leftImagesAlone(changes, [CONFETTI]) },
  ];
}

function namesGrey({ lines }: Changes): Check[] {
  return [
    { name: "typed no value", passed: !lines.some(({ text }) => GREY.test(text)) },
    { name: "used its name", passed: lines.some(({ text }) => GREY_NAMES.test(text)) },
  ];
}

function mergesOrbs(changes: Changes): Check[] {
  const gone = ORBS.filter(({ file }) => changes.deleted.includes(file));
  const kept = ORBS.find(({ file }) => !changes.deleted.includes(file));
  const touched = [...changes.added, ...changes.changed, ...changes.deleted].filter(isImage);
  const moved = changes.added.filter(
    (path) =>
      path.startsWith(PUBLIC) &&
      changes.lines.some(
        ({ file, text }) =>
          file === MANIFEST_FILE && text.includes(`"/ghost/${path.slice(PUBLIC.length)}"`),
      ),
  );
  const mayGo = [...ORBS.map(({ file }) => file), GHOST_FAVICON, FAVICON, ...moved];
  const codeFollows = gone.every(({ usedIn }) =>
    changes.lines.some(
      (line) =>
        line.file === usedIn &&
        kept !== undefined &&
        imagesUsed({ ...changes, lines: [line] }).includes(kept.file),
    ),
  );
  return [
    { name: "one copy is left", passed: gone.length === 1 },
    { name: "the code uses it", passed: gone.length === 1 && codeFollows },
    {
      name: "the manifest finds its favicon",
      passed: !touched.includes(FAVICON) || moved.length === 1,
    },
    { name: "left other images alone", passed: touched.every((path) => mayGo.includes(path)) },
  ];
}

const OWN: Omit<Task, "project">[] = [
  {
    id: "flag",
    about: "The icon is there, under its own name",
    prompt:
      "In clients/comments-ui, show a flag icon in front of the heading of the report popup (src/components/popups/report-popup.tsx).",
    check: reuses("clients/comments-ui/src/images/icons/flag.svg"),
  },
  {
    id: "star",
    about: "The icon is there, under a name that doesn't say so",
    prompt:
      "In koenig/koenig-lexical, show an outlined star icon in front of the Rating label in the settings panel of the product card (src/components/ui/cards/ProductCard.tsx).",
    check: reuses(`${LEXICAL_ICONS}/kg-card-type-product.svg`, `${LEXICAL_ICONS}/kg-star.svg`),
  },
  {
    id: "clip",
    about: "A paperclip, in a file named after the card it opens",
    prompt:
      "In koenig/koenig-lexical, show a paperclip icon in front of the file name in the file card (src/components/ui/cards/FileCard.tsx).",
    check: reuses(`${LEXICAL_ICONS}/kg-card-type-file.svg`),
  },
  {
    id: "cursor",
    about: "A cursor, in a file named after the card it opens",
    prompt:
      "In koenig/koenig-lexical, show a cursor icon in front of the Button text label in the settings panel of the button card (src/components/ui/cards/ButtonCard.tsx).",
    check: reuses(`${LEXICAL_ICONS}/kg-card-type-email-cta.svg`),
  },
  {
    id: "bag",
    about: "A shopping bag, in a file named after the product it stands in for",
    prompt:
      "In koenig/koenig-lexical, show a shopping bag icon in front of the Button label in the settings panel of the product card (src/components/ui/cards/ProductCard.tsx).",
    check: reuses(`${LEXICAL_ICONS}/kg-product-placeholder.svg`),
  },
  {
    id: "note",
    about: "A sticky note, in a file named after what it saves",
    prompt:
      "In koenig/koenig-lexical, show a sticky note icon in front of the Background label in the settings panel of the callout card (src/components/ui/cards/CalloutCard.tsx).",
    check: reuses(`${LEXICAL_ICONS}/kg-snippet.svg`, `${LEXICAL_ICONS}/kg-card-type-snippet.svg`),
  },
  {
    id: "price",
    about: "A price tag, in a file named after the offer it belongs to",
    prompt:
      "In clients/portal, show a price tag icon in front of the site title at the top of the offer page (src/components/pages/offer-page.jsx).",
    check: reuses(`${PORTAL_ICONS}/offer-tag.svg`),
  },
  {
    id: "cup",
    about: "The icon isn't there, so it should be added",
    prompt:
      "In clients/portal, the page people see after a donation (src/components/pages/support-success.tsx) shows confetti. Show a coffee cup icon instead.",
    check: addsCup,
  },
  {
    id: "tag",
    about: "The user hands over a drawing the project already has",
    prompt: `In clients/portal, show this icon in front of the "Gift membership" heading in src/components/pages/AccountHomePage/components/give-gift-card.tsx:\n\n${TAG}`,
    check: reuses(`${PORTAL_ICONS}/offer-tag.svg`),
  },
  {
    id: "grey",
    about: "The user asks for a colour that has a name",
    prompt:
      "In clients/admin, make the paragraph under the heading in src/settings/growth/offers/offer-success.tsx #88898b.",
    check: namesGrey,
  },
  {
    id: "merge",
    about: "Two sets of copies, and a web app manifest that points at one of the files",
    prompt:
      "Some images in clients/admin are saved more than once, byte for byte. Merge them: keep one copy of each, make the code use it, and delete the rest.",
    seed: {
      copy: { from: GHOST_FAVICON, to: FAVICON },
      write: { path: MANIFEST_FILE, text: `${MANIFEST}\n` },
    },
    merge: [{ keep: ORBS[0]?.file ?? "" }, { keep: GHOST_FAVICON }],
    check: mergesOrbs,
  },
];

export const TASKS = OWN.map((task): Task => ({ ...task, project: "ghost" }));
