# Dittosaur: project instructions

Local-first developer tool that answers one question about a codebase: do we already have this icon or picture? It indexes image files, finds exact copies and look-alikes, and shows where each one is used.

**Scope (narrowed 2026-12-24, colours added back 2026-12-26).** Images, and the colours in the code: which have a name, which name to use, and where. Typography, spacing, coverage scores, the poster, running agents from the app, renaming files in the user's repo, and CLIP matching were removed. Don't bring them back without asking; `git log` has the code. **Colours** was frozen on 2026-12-27 and is a main tab again since 2026-12-30. The website doesn't present it yet.

**Test repo**: `~/tribe/cohort-live-web` (Nuxt project with many images). Treat it as read-only.

**The name.** Dittosaur was Pigmento up to 0.2.0, and Pika before that. What people already had is carried over: the index (`lib/db/carry-over.ts` copies it once and leaves the old one alone), the config file, the saved UI state, the agent note and a page that is still running. Those are the only places the old names may appear.

## Design Context

### Users

Developers about to add an icon who want to know whether one like it is already in the repo, and the coding agents that add icons for them. Frontend leads cleaning up an icon folder use the same index to find copies and unused files.

### The page

One page with three tabs (Icons, Pictures, Colours), approved 2026-12-24: narrow down, pick, compare. `DESIGN.md` is the reference for colour, type, motion, wording and keyboard; read it before changing anything visible. In short:

- White, soft grey and near-black. The project's own icons and colours are the colour. Orange (`yours`) and blue (`theirs`) belong to the overlay; blue also frames matches on the wall.
- Usable before clever. Nothing may cover, move or delay the icon someone is pointing at.
- Animation runs at 60fps or better, and only when it shows where something came from. Everyday actions stay under 200ms; the few big moments play once (see Motion in `DESIGN.md`).
- Precomputed, never lazy: the indexer stores what a query needs, and the page never draws or hashes an indexed image on request.
- WCAG AA contrast, visible focus, everything reachable by keyboard, reduced motion respected.

## Stack (verified 2026-12-26; re-check current before any phase start)

- **Node 24 LTS**, also the minimum for people who install it (`engines`). `@types/node` stays on 24 to match
- **pnpm 10.33.1** (package manager)
- **Next.js 16.5.3** App Router, TypeScript strict
- **TypeScript 7.1** (no `baseUrl` in tsconfig; `paths` resolve relative to the config file)
- **React 19.3.1**
- **Tailwind CSS v4.3.5** (CSS-first config, no JS config file)
- **Radix Primitives** for Dialog and DropdownMenu
- **`lucide-react`** for UI chrome icons (NOT for the indexed assets, which are user-owned)
- **`drizzle-orm` 0.45** + **`drizzle-kit` 0.31** for SQLite access and migrations
- **`better-sqlite3` 13** + WAL (driver under Drizzle; ships its binaries)
- **`@tanstack/react-query` v5** for all client-side server state
- **`zustand` 5** for UI-only client state (selection, toggles, open/closed), not React Context
- **`sharp` 0.35** (thumbnails and shape fingerprints), **`xxhash-wasm`** (content hash)
- **`zod` 4** (config + API validation)
- **`commander`** (CLI), **`tsx`** (runner), **`jiti`** (TS config loader), **`p-limit`** (bounded concurrency)
- **Biome 2.6** (lint + format, single tool; Markdown, CSS and SVG are left out)
- **Vitest 5** (tests)

**Version policy**: Pins above are what was current at last install. Before a new phase or major dep bump, run `npx npm-check-updates` and check `gh api /repos/:owner/:repo/dependabot/alerts`. If either shows drift, bump first and flag the delta to the user. Don't pin to what a stale plan doc says just because it's written down.

## Keep docs current — use Context7

Before writing code against any library, framework, or SDK, query Context7 (`resolve-library-id` then `query-docs`) for current docs. Training data lags. Use Context7 for:
- New syntax or API surface (Tailwind v4 changed arbitrary-value syntax; Next.js 16 changed a few conventions; Drizzle's query API evolves)
- Version-specific behavior (`/vercel/next.js/v16.2.2`, `/wiselibs/better-sqlite3/v12.6.2`)
- Anything you'd otherwise Google ("how to X in Y")

Only skip Context7 for pure language features (plain TypeScript, vanilla JS, SQL) or for things you've just confirmed in the same session.

Do NOT add: Base Web, styled-components, emotion, styletron, CSS Modules, Vanilla Extract, ESLint, Prettier, Prisma, raw SQL helpers that bypass Drizzle.

## Install notes

- **sharp on Node 24**: If libvips is installed globally via Homebrew (`brew install vips`), sharp builds from source and fails. Set `SHARP_IGNORE_GLOBAL_LIBVIPS=1 pnpm install`.
- **pnpm approves**: pnpm 10 blocks native postinstalls by default. `package.json` declares `pnpm.onlyBuiltDependencies: ["sharp", "esbuild"]`.
- **Security overrides**: `package.json` `pnpm.overrides` forces `esbuild >=0.28.1` for drizzle-kit's legacy `@esbuild-kit/*` loader. Remove it when drizzle-kit drops that loader.

## Styling rules (Tailwind v4)

### Tokens live in `app/theme.css` via `@theme`

`app/theme.css` is the single source of truth, for the page and for the website, for every colour, font, type size, shadow, breakpoint and easing. Read `@theme` before naming any value, and don't copy hex values into docs.

Tokens auto-generate utilities: `bg-surface`, `text-accent`, `border-border`, `font-mono`, `text-base`, `rounded-sm`.

### Spacing scale is dynamic — use plain numbers, not brackets

v4 generates `h-N`/`w-N`/`p-N`/`m-N`/`gap-N` for any integer N off the `--spacing: 0.25rem` base (4px). Multiply your px value by 0.25 to get N.

| px | utility |
|---|---|
| 4 | `h-1` |
| 8 | `h-2` |
| 24 | `h-6` |
| 36 | `h-9` |
| 44 | `h-11` |
| 100 | `h-25` |
| 200 | `h-50` |
| 260 | `w-65` |
| 400 | `w-100` |

Only reach for `h-[37px]` when the value is genuinely off the 4px grid (almost never; if a design has one, push back on the design).

### Arbitrary values — v4 syntax

```html
<!-- CSS variable reference: parentheses (auto-wrapped in var()) -->
<div class="bg-(--color-accent)">

<!-- Literal arbitrary value that isn't on-scale: square brackets -->
<div class="grid-cols-[1fr_2fr_1fr]">

<!-- Setting a custom property inline: square brackets -->
<div class="[--local-gap:1rem] p-(--local-gap)">
```

Old `bg-[--x]` syntax is gone. Parens for CSS var references, brackets for literals + inline prop-setting.

### Icons (UI chrome)

- Export the Lucide icons the chrome uses from `components/icons.tsx`.
- Lucide is for OUR chrome. The indexed user assets are rendered via `/api/preview/:id`, never imported.

## Architecture boundaries (do not cross)

```
UI (app/, components/)
    │ fetch via TanStack Query / SSE
API (app/api/**)
    │ Drizzle queries
Storage (lib/db/)
    │ drizzle-kit migrations
Indexer (lib/indexer/, scripts/dittosaur.ts)
```

- **UI imports from `lib/db/` and `lib/indexer/` are type-only** (`import type`). Runtime data flows exclusively via TanStack Query → `app/api/**`.
- **Only the indexer scans the source tree.** API handlers may `stat` a path to validate it, serve a single asset via `/api/preview/:id`, and read the code lines the index already points at (`/api/tidy`); none of them walk directories. The exception is finding a project to add (`/api/projects`, `/api/folders`), which reads folder names and dates, never what is in a file. `/api/sources/:id/refresh` asks the indexer to look.
- **One writer:** the indexer (assets, sightings, pictures, usages, palettes, `index_runs`), plus `lib/projects.ts` for adding and removing projects. The user's choices about copies (`decisions`) are the exception: `POST /api/tidy` saves them, and the indexer adds what is left to do. Nothing changes images or code in the user's repo; a merge leaves Dittosaur as text for the user's agent. The only thing Dittosaur writes into a repo is the block `dittosaur init` adds to `CLAUDE.md` / `AGENTS.md`. The page, CLI and MCP server share one index, `~/.dittosaur/dittosaur.db` (`DITTOSAUR_HOME` moves it).
- **Cross-process exclusion lives in SQLite.** The `index_runs` partial unique index is the lock; the in-process `globalThis` registry holds live handles only. Never add a JS-only guard for something a second process can race.
- **Every UI-facing query must hit an index.** Drizzle gives you type-safe query builders; if the compiled SQL has an unindexed scan on a >1k-row table, it's a bug.
- **Never mount hundreds of rows at once.** The wall is a canvas, tiles stop at 160, and long lists add 48 rows at a time as you scroll.

## Data layer (Drizzle)

- Schema lives at `lib/db/schema.ts`. One `pgTable`-style definition per table. Relationships defined via `relations()` for type-inferred joins.
- Migrations generated with `pnpm db:generate`. `getDb()` applies them, so nobody runs a migration by hand.
- Queries live in `lib/db/queries/{domain}.ts`. One exported function per use case. Never compose queries inline inside route handlers.
- Connection singleton at `lib/db/client.ts`: one index per machine, in `~/.dittosaur`, WAL mode.
- Prefer Drizzle's query API (`db.query.assets.findMany({...})`) over raw SQL. Drop to raw `sql\`...\`` only for `PRAGMA` and for expressions the builder lacks.
- Transactions: `db.transaction((tx) => { ... })`. Always wrap bulk writes.

## Data fetching (TanStack Query)

- `QueryClientProvider` at `app/providers.tsx`. One client per app.
- Query keys are tuples, hierarchical, typed via a key factory in `lib/queries/keys.ts`:
  ```ts
  export const qk = {
    sources: ["sources"] as const,
    stock: (sourceId: number) => ["stock", sourceId] as const,
    similar: (assetId: number) => ["asset", assetId, "similar"] as const,
    sets: (sourceId: number) => ["sets", sourceId] as const,
  };
  ```
- One `use*()` hook per query, colocated with the component that first consumes it, then promoted to `lib/queries/` if reused.
- Mutations (re-index, add source, match) use `useMutation` with explicit `onSuccess` invalidation of the relevant keys.
- Never call `fetch` directly in components. Always through a `useQuery`/`useMutation` wrapper.
- `staleTime` defaults to `Infinity` for index data (it only changes when the indexer runs); `/api/status` is SSE, not polled.

## UI state

`useExplorerStore` (`lib/store.ts`) keeps what survives a reload: the selected project, which projects have played their first look (`greeted`) and shown their colours (`unveiled`), and whether the tour is over, in `localStorage` under `dittosaur:ui` (and, once, the merges carried over from the cleanup plan of older versions). Choices about copies are in the database. What is on screen (the trail of views, the chosen image, the overlay) lives in `lib/search/useSearch.ts` and is never saved. Every async step there checks `turn`, so an older answer can't replace a newer one. The Colours tab has its own trail in `lib/colour/views.ts`: pure functions, used by `useColours`.

## Adding a project

`ProjectPicker` is the one place to add a project, in a dialog (`AddProject`) and on the first-run screen (`FirstProject`).

- `lib/find-projects.ts` lists folders with a `.git` or a `package.json`: three levels down from the home folder, and beside projects that were already added. It skips Desktop, Documents, Downloads and the like, because looking there makes macOS ask for permission. Git worktrees are left out until someone searches for them.
- A text that starts with `/`, `~` or a drive letter is a path. `/api/folders` completes it.
- `lib/choose-folder.ts` opens the macOS folder window from the server, which knows the real path. Never use a folder input in the page: browsers hide the path and ask to upload every file.
- `requireProject` guards every way in (the page, the terminal, the MCP server). A folder that holds other projects, or has no sign of being one, is refused with a 409; the page asks, and `--anyway` or "Add it anyway" adds it. Folders that were added before are never asked about again.
- Everything ends in `POST /api/sources`, which starts reading the folder. From the terminal: `dittosaur [folder]`, or `dittosaur source add <path>`.

## Directory layout

```
app/
  layout.tsx        Root HTML + fonts; wraps every route in <Shell> chrome
  providers.tsx     "use client" — QueryClientProvider
  globals.css       Tailwind @import
  theme.css         @theme tokens and base styles, shared with site/
  page.tsx          Loads the project's images, renders SearchScreen
  api/**            Route handlers, zod-validated
components/
  Shell.tsx         Decides between first run, indexing and the page
  layout.ts         The grid that all three tabs share: wall on the left, panel on the right
  search/           The page: bar, tabs, wall, matches, overlay, the panel and its phone sheet
  colours/          The Colours tab: wall, answers, lists, the merge
  tidy/             Tidying up copies: the round, the hand-over, the ending
  tour/             The first-visit tour: a note, its dinosaur, and what each note points at
  projects/         Choosing a project: the picker, its dialog, the first-run screen
  indexing/         The first reading, and the line that shows the code is still being read
  primitives/
lib/
  search/           Names, groups, views, wording, keyboard, picture input
  colour/           Reading colours from code, sorting, answers, wording, plans, the trail
  wall/             Canvas walls: the icon grid and how it arrives, the colour treemap and its curtain, saving a picture
  git/              What a branch adds and removes
  picker/           The rows of the project picker and its keyboard
  hooks/            useSelectedSource, useBatches, useCopying, useLastVisit, useSteady
  config/           zod schema + jiti loader
  db/
    schema.ts       Drizzle table definitions
    client.ts       Singleton + WAL
    queries/        Per-domain query functions
    migrations/     Generated by drizzle-kit
  indexer/          scan, hash, sightings, pictures, arrange, usage, built-paths, reach, stale, refresh, written-path, pin, merges, colours, palette
  match/            draw, drawing, parts, kind, shape, compare, scene, known icons, verdict, answer, find
  mcp/              stdio server, find_similar_asset, find_colour, init block
  tidy/             sets of copies, line changes, status, text for the agent, the round
  tour/             The steps of the tour, their words, and where a note goes
  queries/          TanStack query key factory + shared hooks
  store.ts          zustand store
  motion.ts         The easing curves for scripts, and the reduced-motion check
scripts/dittosaur.ts    CLI entry (commander), binary name `dittosaur`
scripts/build-demo.ts   Reads a Ghost checkout into site/public/demo
evals/                  Tasks for a coding agent, and how each one is scored
site/                   The website, a second Next app (see "The website")
drizzle.config.ts
biome.json
```

**New files.** While the page is visible it asks `POST /api/sources/:id/refresh` every 5 seconds (`lib/queries/refresh.ts`). `lib/indexer/refresh.ts` compares the paths, sizes and dates of the images, and starts a reading only if something changed. When the page opens or its window gets the focus, it also looks at the dates of the code files. `sightings` holds when the indexer first saw each path, and `noteSightings` gives a moved file the date of its old path. What was there at a project's first reading is never new. The page lists what was first seen after the last day someone looked: `lib/visits.ts` keeps that date per project, the same for a whole day, in `localStorage` under its own key `dittosaur:visits`, so two open tabs can't overwrite each other. A first visit counts only once the index is up to date. `useSteady` holds new images back until the wall and the panel were left alone for two seconds. The website has no such route and never asks.

**Usage.** A line that names an image counts as a use only when it can be tied to one exact file: `written-path.ts` decides what kind of path the line holds, and `pin.ts` follows it from the code file, from the nearest `package.json` folder, or accepts it because nothing else has that name. Otherwise every image with the name gets it as "might be used" (`usages.sure` is false). A wrong use is worse than an open one, so when a line can be read two ways, leave it open. Never add the two counts together on screen, and never call an image unreferenced while it has either.

**Paths to copy.** The scan stores each sure path as the code has it (`usages.written`). `learnWays` in `lib/match/ways.ts` learns from those lines how this project turns a file's path into a written one, and gives null where the code uses relative paths or has no example. Each code file counts once per way, so one page full of links can't decide for the project. `suggestPlace` in `lib/match/place.ts` picks a folder and a name for a picture with no sure match, and gives null unless at least 60% of its nearest files (3 to 10 of them, the same type, all with or all without colour) share a folder. No suggestion is better than a wrong one. Tests and JSON files never count as an example.

**Copies.** `lib/tidy/sets.ts` rebuilds the sets of identical files from every reading; only the choice is stored (`decisions`, keyed by content hash). `statusOf` in `lib/tidy/status.ts` is the one place that says how far a set is. A merge is done when the copies are gone and no sure line leads to a deleted one, which `lib/indexer/merges.ts` checks on every index. The page and `dittosaur plan` build the agent's text with the same `mergeBrief`. It must not mention a command that is not published yet.

**Matching.** `lib/match` is the only matcher; the page, `dittosaur match` and the MCP tool all go through `matchPicture`. Every image is drawn at 96px and sorted into icon or picture (`kind.ts`), and the two are never compared with each other. Icons are ranked by shape fingerprint (`shape.ts`, `compare.ts`) and named with the help of `known.json` (Lucide and Phosphor drawings and tags, rebuilt with `node scripts/build-known.mjs`). Pictures are ranked by sliding one small grey copy over the other at several sizes (`scene.ts`). The limits are at the top of `verdict.ts`. `namesOf` works out which known icons a stored icon is drawn like, and the indexer keeps their names in `pictures.shows`, closest first, so a search for "paperclip" also finds `kg-card-type-file.svg`. `lib/search/stock.ts` puts an icon drawn like the word itself before other words for it, and lets a tag count only for the closest drawing: further down, tags add more wrong files than right ones. An empty `shows` means nothing known is close enough; null means the indexer still has to look, so set it to null in a migration when `known.json` or `namesOf` changes. `haveImagesChanged` counts a null as a change, so nothing else has to start that reading. A shape is a hint, so the answer says "may be". When nothing matches, an agent gets up to five files to open first (`WORTH_A_LOOK` in `verdict.ts`): for a name, the ones closest to our own drawings of that word, because an agent's sketch ranks the right file far lower. A pasted screenshot is also cut into parts (`parts.ts`), and the part that matches best wins, so a label beside an icon is left out. Only `draw.ts`, `find.ts` and `known.ts` use sharp or the database; `answer.ts`, `drawing.ts` and `known-icons.ts` must stay free of Node, because the website runs them in the browser. If you change how a fingerprint is made or what counts as an icon, the stored ones no longer match: add a migration that clears `pictures` and `last_indexed_at`.

**What agents read.** Dittosaur never calls a model, but four texts steer someone else's: the block from `dittosaur init` (`lib/mcp/init.ts`), the server and tool descriptions (`lib/mcp/server.ts`), and the plans for merging copies and fixing colours (`lib/tidy/brief.ts`, `lib/colour/brief.ts`). Run `pnpm evals` before and after changing one, except for the colour plan, which has no task yet.

**Blank SVGs.** An SVG in which nothing can be seen, because the project's CSS gives it its colour, is drawn in ink (`drawable.ts`). Every place that shows or reads an SVG goes through `drawable`, so the picture and the fingerprint agree.

**What it can't see.** `lib/indexer/reach.ts` counts code files that draw their own SVG and files that import an icon package. The page and `find_similar_asset` say so next to an answer. A path that code builds from pieces (`built-paths.ts`) makes the files in that folder "might be used".

**Colours.** A palette is read when something asks for it (`lib/indexer/palette.ts`): the page, in the background once the images are on the wall and after every index, `find_colour` or `check`. It is never part of the index itself. `lib/indexer/colours.ts` finds the code files (what git keeps, submodules too) and stores one finished `Palette` per project as JSON in `palettes`; the page sorts and searches it without asking again. The steps in `lib/colour`:

1. `read.ts` turns a file into a `Reading`: names defined, values typed, names used. `styles.ts` reads CSS, Sass, Less and Stylus, `classes.ts` Tailwind classes, `code.ts` everything else. Values in drawings, emails, data lists and rainbows are set `aside`.
2. `resolve.ts` and `tokens.ts` follow each name to its value in light and dark mode. The `:root` or `@theme` value wins over one theme's. A name only counts as usable in light mode if it is defined at the root, in a light or default theme, or by one selector that defines a whole palette (20 names). Otherwise it belongs to one component or theme, and is never offered.
3. `sort.ts` gives every colour one kind: `token` (has a shared name), `drift` (closer than `SAME`, ΔE2000 2, to a token that could replace it), `loose` (typed in several places) or `once`.
4. `swap.ts` decides whether a name may replace a typed value, `missing.ts` which names nothing defines and which tokens have no reference.

A false claim costs more than a missed one. `canSwap` only says yes when the name does the same job, is used in at least two files, works in the same package and mode, and can be read in that file (a Sass name never goes into a template or a `--name`, and a CSS name never into a Sass function). A name counts as missing only after its fallback, the imported stylesheets (`lib/indexer/imported-styles.ts`), names that code sets piece by piece and Tailwind's own list were checked. Where an imported stylesheet can't be found, nothing in that package is called missing, and the page and `check` say so. Values that can't read a CSS name (canvas, web manifests, `<link>`, link-preview images) are never offered one. When you change a rule, compare before and after on a few real projects, and look at every difference.

`repeats.ts` finds one shade defined twice. Most tokens that look alike are meant to: a hover shade next to its default, or `--text-default` next to the grey it uses. So it compares only plain shades (`-600`, `-n500`, `-grey-73`, white, black) from different scales in the same package, with typed values that match in light and dark mode. The plan points the repeat at the shade used most and changes nothing else.

The page and `find_colour` both answer through `answerFor`. The name for each job is the one used most for it, unless its own name says another job; a Sass name needs twice the uses of a CSS one, because it works only in files that load it. An agent acts on `writeAs` without looking, so leave it null whenever the name is a guess: nothing uses it yet, or it is not used for that job. If you change what a palette stores, add a migration that clears `last_indexed_at`.

`dittosaur check` (`lib/colour/branch.ts`) reads the project fresh, without the index, and keeps what sits on lines the branch added. A value counts only if the branch types it more often than it removes it, so moving or editing a line never blames anyone for an old colour. It reports and exits 0; only `--strict` fails, because some hits are deliberate and there is no way to mark them.

Known gaps: Tailwind's default palette classes (`bg-red-500`), and uses of colours that a JS theme file exports.

## The npm package and the downloads

`npx dittosaur` is `dist/cli.js` plus `dist/app`, a standalone Next build that `scripts/page.ts` starts on 127.0.0.1. `npm pack` builds both (`scripts/build-cli.mjs`).

The page runs in the background, one per `DITTOSAUR_HOME`. `page.json` there holds its port and process id, and `page.log` what it printed. A process is stopped only when the page on that port reports the same id, so an old `page.json` can never end something else. A page left over from another version is replaced on the next `dittosaur`. API routes load a project's config with `loadOwnConfig`, never `loadConfig`: any account on the computer can call them, and a config file is code.

`install.sh` is for people without Node, on Apple silicon Macs and x64 Linux. Everyone else is told to use `npx dittosaur`; to add a system, add it to `SYSTEMS` in `bundle.mjs`, to `install.sh` and to the workflow. `scripts/bundle.mjs` builds what it downloads: the npm package, its dependencies and a Node binary for each system, plus `SHA256SUMS`. It installs to `~/.dittosaur/app` and links `~/.local/bin/dittosaur`. It never edits shell settings. `install.sh` always takes the latest published GitHub release. `https://dittosaur.dev/install` forwards to it (`site/public/_redirects`), so keep that address working if the website moves. Raise `NODE` in `bundle.mjs` with each release.

- `dependencies` is what a user's machine installs. Anything only the page needs goes in `devDependencies`, because the page ships prebuilt.
- `sharp`, `better-sqlite3` and `jiti` are never copied into `dist/app`; npm installs them for the user's machine. `jiti` finds its own files at run time, so bundling it breaks every project with a config file.
- No dependency may need an install script: npm 12 blocks them, and `npx dittosaur` would not start.
- `proxy.ts` refuses API requests from other websites and other hosts. Keep it: the API can read any project folder.
- Merging a new `version` in `package.json` releases it: `.github/workflows/release.yml` runs the tests, builds the package and the downloads, tries both on a Mac and on Linux, and `scripts/release.sh` publishes to npm and GitHub. So merge a version PR only when Chinmay says so. Write what is new in `.github/release-notes.md` under `### What's new in <version>`; the workflow stops if that line names another version.
- npm trusts that workflow by its file name, so there is no npm token to keep. If the file is renamed, run `npm trust` again. If a release stops halfway, use "Re-run failed jobs": it carries on with the same files.
- The workflow also runs, without publishing, on a PR that touches the release files. A version PR skips that: the same checks run after the merge, before anything is published, and GitHub's Macs can take a while to start. No other PR is tested on GitHub, so run the tests by hand.

## The website

`site/` is a static Next export (`pnpm site:build` writes `site/out`). It never ships in the npm package.

- It runs the real page, search and matcher. `site/next.config.ts` swaps three modules for stand-ins in `site/demo`: the API client, the preview address and the project menu. When you add an API route that the page needs, add its answer to `site/demo/client.ts`. The known icons are measured in a worker (`drawings.worker.ts`) as soon as the demo opens, because that takes seconds and would freeze the page.
- The data is real: `pnpm site:demo <checkout>` indexes Ghost (MIT, SVG files only) and writes `site/public/demo`, the six sample answers, the agent's answer and `icons.webp`, one sheet with every icon the landing page moves around (`site/demo/wall.json` is its order). Counts on the page come from that data, so don't type numbers into the copy.
- `site/stage` draws the landing page's icons on one canvas (`Stage.tsx`). A section says which arrangement it wants with `data-scene`; `scenes.ts` has one function per arrangement that returns a target for every icon, and `engine.ts` moves them there. The sections and the stage share `useShow` (`show.ts`): what was picked, searched or chosen. The words to try on the page are in `site/app/page.tsx`; at most two of them may find a single icon. `sheet.ts` is the layout of `icons.webp`, for the script that draws it and the page that reads it.
- The landing page names Ghost once, in the footer's credit. Everywhere else it says "the project" or "this project", because visitors don't know Ghost and the page isn't about it. The full demo at `/try/` shows the name, as the app does for any project.
- Link previews: `sharing()` in `site/app/sharing.ts` writes the tags for a page, and `opengraph-image.png` beside the page is its picture (1200 by 630). A page that sets `openGraph` replaces all of it, so always go through `sharing()`.
- It is on Cloudflare Pages, at `dittosaur.dev`. `dittosaur.pages.dev` shows the same site; keep it working, because the READMEs of 0.4.1 and older on npm link to it. Every push to `master` builds and uploads it (`.github/workflows/site.yml`), so a merge is live a few minutes later. Don't merge text about a feature before the release that has it. The workflow needs the repository secrets `CLOUDFLARE_API_TOKEN` (may edit Pages, nothing else) and `CLOUDFLARE_ACCOUNT_ID`. By hand: `SITE_URL=https://dittosaur.dev pnpm site:build`, then `npx wrangler pages deploy site/out --project-name dittosaur --branch master`. Another branch name makes a preview, not the live site.
- Say only what the code does. Never use private repos, or n8n (its licence isn't open source), in screenshots or examples.

## Commands

- `pnpm dev` — Next dev (Turbopack)
- `pnpm build && pnpm start`
- `pnpm index` — `tsx scripts/dittosaur.ts index`
- `pnpm index:full` — drop caches, re-scan everything
- `pnpm dittosaur <cmd>` — general CLI (`stop`, `status`, `source add <path>`, `source remove <id>`, `match <file>`, `plan`, `check`, `mcp`, `init`)
- `pnpm db:generate` — drizzle-kit generate (new migration from schema diff)
- `pnpm db:studio` — drizzle-kit studio (web UI for inspecting DB)
- `pnpm evals <checkout>`: give a coding agent real tasks, with and without Dittosaur, and score them; `--set drawn` has the icons picked at random (see `evals/README.md`; it uses your Claude allowance)
- `pnpm typecheck`: `tsc --noEmit` for the app and the website
- `pnpm site:dev`, `pnpm site:build`, `pnpm site:demo <Ghost checkout>`: the website
- `pnpm lint` — `biome check .`
- `pnpm fmt` — `biome format --write .`

## Coding rules (in addition to `~/.claude/rules/*`)

- No em-dashes (use commas, colons, semicolons, or restructure)
- **Cross-module imports go through the `@/` alias**, not relative `../` walks. `@/*` is mapped to the project root in `tsconfig.json`. Short in-directory imports (`./Sibling`, `../parent`) are fine — but any path climbing out of the current feature (e.g. from `components/detail/` into `lib/` or `app/`) MUST use `@/lib/...`, `@/components/...`, `@/app/...`. Never write `"../../../lib/..."`.
- No comments unless the WHY is non-obvious. Never explain WHAT the code does.
- Immutable data. No mutation of objects; spread and return new.
- Files < 400 lines. Functions < 50 lines. Prefer many small files.
- No nested ternaries. Use `if/else` or early returns.
- No `console.log` in committed code.
- API responses follow `ApiResponse<T>` from `~/.claude/rules/patterns.md`.
- All user input validated with zod at the API boundary.
- No mocking the DB in tests (when we add tests). Integration tests hit a real `data/test.db` seeded by a fixture.

## When adding a new UI primitive

1. Is there a Radix primitive? Use it (unstyled, then style with Tailwind).
2. Is the design custom enough that a raw `<button>`/`<div>` with Tailwind is clearer? Use that.
3. Do NOT install a new component library to solve one button.

## When adding a new indexer stage

1. Write the pure function in `lib/indexer/<stage>.ts` with a typed input and output.
2. Add the stage to `lib/indexer/run.ts` as a sequenced step, writing inside a `db.transaction()`.
3. If new columns are needed: add to `lib/db/schema.ts`, then `pnpm db:generate`.
4. Update `lib/db/queries/*.ts` with any new query that reads the field.
5. Run `pnpm dittosaur index --full` against a real repo to verify end-to-end.

## When adding a new API route

1. Define zod input schema at the top of the route file.
2. Import the query function from `lib/db/queries/*.ts`; never compose Drizzle calls inline.
3. Wrap response in `ApiResponse<T>`: `{ success: true, data: ... }` or `{ success: false, error: ... }`.
4. Add a matching `useQuery` hook in the caller component or `lib/queries/`.

## Verification before calling a change done

1. `pnpm typecheck && pnpm lint && pnpm test` clean
2. `pnpm dev` renders; manually walk the affected screens
3. For DB changes: `pnpm db:studio` and verify counts/indexes, or `sqlite3 ~/.dittosaur/dittosaur.db`
4. For indexer changes: `pnpm dittosaur index --full` against a real repo
5. Visual check against `DESIGN.md`, including a phone width and keyboard only

## Git workflow (PRs, not direct pushes)

- **Never push directly to `master`.** Branch from up-to-date `origin/master`
  (`git fetch origin && git switch -c <kebab-name> origin/master`), push the
  branch, and open a PR with `gh pr create`. Master lands only via merged PRs.
- Plain descriptive branch names, no username prefix (`~/.claude/rules/workflow-guardrails.md`).
- Rebase on current `origin/master` before opening/updating the PR.
- (Adopted 2026-07-23, replacing the earlier per-phase commit-and-push-to-master flow.)

## Never do

- Push directly to `master` — open a PR instead (see Git workflow above)
- Start a dev server unprompted (from `~/.claude/rules/workflow-guardrails.md`)
- Install a component library other than Radix Primitives + lucide-react
- Add CSS-in-JS runtime libraries
- Add ESLint or Prettier (we use Biome)
- Write `style={{}}` inline except in test/sandbox files
- Bypass the API layer from UI code
- Bypass Drizzle by hand-writing SQL strings (except for `PRAGMA`)
- Hash or rasterize indexed images at request time; the indexer stores what a query needs
- Add a `tailwind.config.js` — v4 config lives in CSS via `@theme`
- Use em-dashes
