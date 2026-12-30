# dittosaur

> Paste an icon. See if you already have it.

Dittosaur reads every image file in a codebase, so you can check for one before
you add another. Paste an icon and it tells you whether the project already has
it, lays yours over the closest one, and shows where that file is used.

**[Try it in your browser](https://dittosaur.pages.dev/try/)**, on the icons of Ghost, an open source blogging app. What you paste stays in your browser.

![A pasted gift icon laid over the one in Ghost, with the verdict "Ghost has one very like it"](./docs/screenshots/icon.webp)

Local-first. Runs on your computer. Nothing is uploaded. The MCP server for coding
agents (`dittosaur mcp`) is local stdio only: no network listener, no remote transport.

```
local-first · macos · linux · windows · MIT
```

## What it does

- Scans every image and icon file under one or more local folders.
- Finds exact copies by content, look-alikes by how they are drawn, and images with similar names or meanings.
- Shows where each image is referenced in your code and styles, and which ones nothing references.
- Walks you through the copies one set at a time. You choose which file stays, your coding agent makes the change, and Dittosaur reads the code again to confirm it.
- Reads the colours in your styles, components and theme files: which have a name, which are typed out by hand, and which are so close to a token that nobody could tell.
- Lets coding agents ask the same questions before they add an icon or type a colour.

It compares files. Icons drawn inside a component, and icons from a package such as `lucide-react`, are not compared yet. Dittosaur counts them and says so next to its answer.

## Quick start

On a Mac with Apple silicon, or on x64 Linux, install it with one line. It brings its own copy of Node, so nothing else is needed:

```sh
curl -fsSL https://dittosaur.pages.dev/install | sh
```

Then, inside any project:

```sh
dittosaur
```

With [Node](https://nodejs.org) 24 or newer, on Windows too, `npx dittosaur` does the same without installing anything.

It reads the project's images and opens the page in your browser. Run it in another project to add that one too. The page keeps running in the background; `dittosaur stop` ends it, or `npx dittosaur stop` if you didn't install it. Only this computer can open it, but that includes other accounts on it.

Everything is kept in `~/.dittosaur`. The one command that writes into your project is `dittosaur init`, which adds a short note for coding agents. To update, run the install line again. To remove it, run `dittosaur stop`, then delete `~/.dittosaur` and `~/.local/bin/dittosaur`.

### Coming from Pigmento

Dittosaur was called Pigmento up to version 0.2.0. Start by running `dittosaur` in one of your projects. The first time, it copies your projects and choices from `~/.pigmento` and replaces the Pigmento page if that is still running. A `pigmento.config.ts` keeps working. If you set `PIGMENTO_HOME`, rename it to `DITTOSAUR_HOME` and keep the folder.

If your coding agent uses Pigmento, connect it again:

```sh
claude mcp remove pigmento
claude mcp add dittosaur -- dittosaur mcp
```

Then run `dittosaur init` in each project where you ran `pigmento init`. It replaces the old note. If you didn't install Dittosaur, use `npx -y dittosaur mcp` after the `--`, and `npx dittosaur init`. When you no longer need Pigmento, delete `~/.pigmento` and, if you installed it with the one line, `~/.local/bin/pigmento`.

## In the app

One page with three tabs: **Icons**, **Pictures** for illustrations, photos, screenshots and backgrounds, and **Colours** for the colours in your code. You can look around while the code is still being read; the uses fill in when it is done.

- **Type a name.** It also finds other words for the same thing, so "bin" finds `trash.svg`, and icons whose file name says something else: "paperclip" finds `card-type-file.svg` if that is what it is drawn like. It corrects a typo.
- **Give it a picture.** Paste or drop an icon, a screenshot, or SVG or JSX code. You get a verdict and the closest files. In a screenshot, Dittosaur finds the icon and leaves out the label next to it. Icons are laid over each other; drag to pull them apart. Pictures are found even after they were resized, cropped or recoloured, and shown side by side.
- **Click an image** and its details are on the right: the format, dimensions and file size, the lines of code that mention it, and its path the way your code writes it, such as `~assets/icons/bell.svg`, or the file's own path where the code uses relative ones. From there, see its exact copies, other sizes and styles, look-alikes and similar names. Pointing at an image shows its name without opening anything.
- **See what is new.** Save an icon while the page is open and it shows up within seconds, with the file it looks like. The list covers everything added since the last day you looked.
- **No match?** When most of the nearest files are in one folder, Dittosaur suggests saving yours there, named like the files around it.
- **Clean up duplicates.** Review them with the keyboard: `Enter` keeps the suggested file, `S` leaves a set separate. **Pick the best** settles every likely set at once, and you can still change any of them. Every line that has to change is shown before you decide. Then copy the instructions for your coding agent, and press **Check the code** when it is done. Whatever doesn't match yet is listed.
- **Check what nothing references.** Copy the instructions, and your agent looks into each file before anything is deleted.

![Every colour in Ghost on one wall, with counts of tokens, drifting, hard-coded and one-off colours](./docs/screenshots/colours.webp)

In **Colours**:

- **Paste a colour** in any CSS form, on any tab. You see whether the project has it or one you couldn't tell apart, and the name to use for text, backgrounds and borders. **See where it's used** adds the lines of code and what the name turns into in dark mode.
- **See what drifted.** Colours typed by hand that are almost a token are listed with the token beside them. Untick any you want to keep, press **Merge them**, and paste the plan to your coding agent.
- **Worth fixing** lists names the code asks for that nothing defines, places that type out a value that has a name, tokens that repeat another one, and tokens with no reference.
- **Save as a picture** keeps the whole wall as an image.

**Before you merge**, run `dittosaur check`. It compares your branch, including work you haven't committed, with the main one, and lists only what you added: values that already have a name, names nothing defines, and colours that are new to the project. Older ones are left alone. It reads the code directly, so it also works in CI:

```yaml
- uses: actions/checkout@v4
  with:
    fetch-depth: 0
- run: npm ci
- run: npx -y dittosaur check --strict
```

`--strict` fails the job when a colour has a name or a name isn't defined. New colours are only listed.

It reads CSS, Sass, Less, Stylus, Tailwind, JS, TS, JSX, Vue, Svelte, Astro and HTML. Tailwind's default palette (`bg-red-500`) and colours used through a JS theme file aren't counted yet.

Dittosaur never changes your images or your code itself.

## For coding agents

Connect Dittosaur to your agent as an MCP server. For Claude Code:

```sh
claude mcp add dittosaur -- dittosaur mcp
```

Without installing it, use `npx -y dittosaur mcp` after the `--`.

It has two tools.

`find_similar_asset` takes one of three things: the `path` of an image file, the `svg` code of an icon, or a `name` to look for. It returns the answer in words, a verdict (`same`, `near`, `drawn`, `named`, `close`, `related` or `none`) and the closest images already in the project, each with the path your code would use. When nothing matches for sure, it names the files worth opening first, and it can say where to save a new file and what to call it. It always says how many files it checked, and how many icons it could not check because they are drawn in code or come from a package.

`find_colour` takes a colour value and what it is for: text, a background, a border or an icon. It returns the name to write, where that name is defined, what it turns into in dark mode, and a real line that uses it, so the agent writes it the way your code does. When no name fits for sure it says so and gives none.

`dittosaur init` adds a short note to `CLAUDE.md` or `AGENTS.md` telling agents to call them before they add an icon or type a colour, and to run `dittosaur check` when they are done.

## Stack

| | |
|---|---|
| Runtime | Node 24, pnpm 10 |
| App | Next 16 App Router, React 19, TypeScript strict |
| Styling | Tailwind CSS v4 (CSS-first config) + Radix Primitives |
| Data | SQLite via better-sqlite3 with WAL, Drizzle ORM |
| Indexing | sharp (one thumbnail and one shape fingerprint per image), xxhash-wasm (content hash) |
| Lint/format | Biome (one tool) |

UI never imports from `lib/db/` or `lib/indexer/`; everything goes through `app/api/**` via TanStack Query. The indexer is the only writer. See [`CLAUDE.md`](./CLAUDE.md) for the engineering rules and [`DESIGN.md`](./DESIGN.md) for the design system.

## Configuration

None is needed. To change what Dittosaur reads, add a `dittosaur.config.ts` to the root of your project. These are the defaults:

```ts
export default {
  extensions: ["svg", "png", "jpg", "jpeg", "webp", "gif"],
  ignore: ["**/node_modules/**", "**/.next/**", "**/.nuxt/**", "**/dist/**"],
};
```

Add `codeRoots: ["../other-package"]` to look for references outside the project folder as well. Set `DITTOSAUR_HOME` to keep the index somewhere other than `~/.dittosaur`.

## Commands

```sh
dittosaur [folder]               # read a project and open the page (--anyway for a plain folder)
dittosaur stop                   # stop the page that runs in the background
dittosaur match <file>           # check a file against the project you are in
dittosaur plan                   # print the merges you chose, as text for a coding agent
dittosaur check [branch]         # list the colours your branch adds that need a look
dittosaur index [--full]         # read new and changed files in every project
dittosaur status                 # list projects
dittosaur source add <folder>    # add a project without opening the page
dittosaur source remove <id>     # forget a project; its files are not touched
dittosaur mcp                    # MCP server for coding agents
dittosaur init                   # add the agent note to CLAUDE.md / AGENTS.md
```

## Working on Dittosaur

Needs Node 24 and [pnpm 10](https://pnpm.io). On macOS, if you have libvips installed via Homebrew, prefix `pnpm install` with `SHARP_IGNORE_GLOBAL_LIBVIPS=1`.

```sh
git clone https://github.com/chinmaykunkikar/dittosaur.git
cd dittosaur
pnpm install
pnpm dev                        # http://localhost:9900
pnpm dittosaur <command>        # the commands above, from source
pnpm typecheck && pnpm lint && pnpm test
pnpm db:generate                # new migration from a schema change
npm pack                        # build the package that npx installs
node scripts/bundle.mjs *.tgz   # build the downloads for install.sh (on a Mac)
```

The website is in [`site`](./site): a static Next export that runs the same search, matcher and page in the browser, on the SVG files of [Ghost](https://github.com/TryGhost/Ghost). It is not part of the npm package.

```sh
pnpm site:dev                   # http://localhost:9901
SITE_URL=https://... pnpm site:build   # writes site/out; SITE_URL is for link previews
pnpm site:demo <Ghost checkout> # reads Ghost again and replaces the demo data
```

## Contributing

See [`CONTRIBUTING.md`](./CONTRIBUTING.md). The short version: TypeScript strict, Biome clean, no em-dashes, immutable data. Open issues and PRs against `master`.

## License

MIT. See [`LICENSE`](./LICENSE). Icon data from other projects is listed in [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md).
