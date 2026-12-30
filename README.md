# Dittosaur

**Get your icons under control.** See every icon file in your codebase, find the duplicates, and check before you add another.

**[Try it in your browser](https://dittosaur.dev/try/)** · [Install](#install) · [Set up your coding agent](#set-up-your-coding-agent) · [Commands](#commands)

![A pasted gift icon laid over the one in Ghost, with the verdict "Ghost has one very like it"](./docs/screenshots/icon.webp)

Ghost, an open source blogging app, has an outline star icon. Its file is called `kg-card-type-product.svg`, so a search for "star" only finds the filled one. Dittosaur compares the drawings:

```console
$ dittosaur match star.svg --top 2
Ghost already has it
    3 refs  koenig/koenig-lexical/src/assets/icons/kg-card-type-product.svg
    1 ref   koenig/koenig-lexical/src/assets/icons/kg-star.svg
```

In the same project, 31 of the 244 icon files have an exact copy somewhere else.

Dittosaur runs on your computer, needs no account and uploads nothing. It never changes your images or your code itself.

## Install

With [Node](https://nodejs.org) 24 or newer, on macOS, Linux or Windows, run this in any project:

```sh
npx dittosaur
```

It reads the images and code, then opens the page in your browser. There is nothing to configure. Ghost's 341 images take 3 seconds the first time and a project with 3,300 takes 10, both on an Apple M5. After that it only reads what changed.

To have the `dittosaur` command everywhere, install it. This works on a Mac with Apple silicon and on x64 Linux, and brings its own copy of Node:

```sh
curl -fsSL https://dittosaur.dev/install | sh
```

The rest of this page writes `dittosaur`. If you use npx, put it in front: `npx dittosaur check`.

## What you can do with it

### Check before you add an icon

Paste or drop an icon, a screenshot, or SVG or JSX code. You get a verdict, the closest files, and your icon laid over the match so you can judge for yourself. In a screenshot, Dittosaur finds the icon and leaves out the label next to it.

Every file comes with the lines that use it and its path the way your code writes it, such as `~assets/icons/bell.svg`. If nothing matches, Dittosaur can suggest a folder and a file name for yours, based on the files around the closest ones. Save it while the page is open and it shows up there within seconds.

Photos and illustrations have their own tab. They are found even after someone resized, cropped or recoloured them.

### Search by what an icon shows

"bin" finds `trash.svg`. "paperclip" finds `card-type-file.svg`, if a paperclip is what it looks like. Typos are fine.

### Clean up duplicates

Dittosaur shows one set of copies at a time and suggests which file to keep. You see every line that has to change before you decide, and you can mark files that are separate on purpose. **Pick the best** settles all the likely ones at once.

Then copy the instructions for your coding agent. When it is done, press **Check the code**, and Dittosaur lists whatever is still left.

### Find files with no reference

You also get a list of the images Dittosaur found no reference to. Code can build a path from pieces, so check each one before you delete it. The page has instructions that let your agent do that.

### Keep your colours in line

![Every colour in Ghost on one wall, with counts of tokens, drifting, hard-coded and one-off colours](./docs/screenshots/colours.webp)

Paste a colour in any CSS form to see whether the project has it, or one you couldn't tell apart, and which name to use for text, backgrounds and borders.

The **Colours** tab also lists:

- colours typed by hand that are almost a token, with the token beside them and a plan your agent can follow
- names the code asks for that nothing defines
- places that type out a value that already has a name
- tokens that repeat another one, and tokens with no reference

## Set up your coding agent

A coding agent that searches file names misses that star too. Connect Dittosaur as an MCP server and it can check by shape. For Claude Code:

```sh
claude mcp add dittosaur -- dittosaur mcp
```

Any agent that supports MCP can run the same `dittosaur mcp`, or `npx -y dittosaur mcp` if you didn't install it. Then, in your project:

```sh
dittosaur init
```

This adds a short note to `CLAUDE.md` or `AGENTS.md` that tells agents when to use it.

| Tool | Give it | Get back |
|---|---|---|
| `find_similar_asset` | an image file, SVG code or a name | whether the project has it, the closest files, and the path to write |
| `find_colour` | a colour and what it is for | the name to write, what it becomes in dark mode, and a line that already uses it |

When nothing fits for sure, both say so. `find_similar_asset` also says how many files it checked and what it couldn't check.

## Check colours in a pull request

`dittosaur check` compares your branch, including work you haven't committed, with the main one. It lists only what you added: values that already have a name, names nothing defines, and colours that are new to the project. In GitHub Actions:

```yaml
- uses: actions/checkout@v4
  with:
    fetch-depth: 0
- run: npm ci
- run: npx -y dittosaur check --strict
```

`--strict` fails the job for the first two. New colours are only listed. Icons aren't part of this check.

## What it can't see yet

- Icons drawn inside a component, and icons from a package such as `lucide-react`. Dittosaur counts them and says so next to its answer.
- Tailwind's default palette (`bg-red-500`), and colours used through a JS theme file.

It reads SVG, PNG, JPEG, WebP and GIF images, and looks for colours in CSS, Sass, Less, Stylus, Tailwind, JS, TS, JSX, Vue, Svelte, Astro and HTML.

## Your files

- Everything Dittosaur keeps is in `~/.dittosaur`. The only command that writes into your project is `dittosaur init`.
- The page keeps running in the background until you run `dittosaur stop`. Only this computer can open it, but that includes other accounts on it.
- The MCP server talks to your agent over stdio and opens no network port. What it answers goes to the model your agent uses.
- To update, run the install line again. To remove it, run `dittosaur stop`, then delete `~/.dittosaur` and `~/.local/bin/dittosaur`.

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

## Configuration

None is needed. To change what Dittosaur reads, add a `dittosaur.config.ts` to the root of your project. These are the defaults:

```ts
export default {
  extensions: ["svg", "png", "jpg", "jpeg", "webp", "gif"],
  ignore: ["**/node_modules/**", "**/.next/**", "**/.nuxt/**", "**/dist/**"],
};
```

Add `codeRoots: ["../other-package"]` to look for references outside the project folder as well. Set `DITTOSAUR_HOME` to keep the index somewhere other than `~/.dittosaur`.

## Contributing

Issues and pull requests are welcome. [`CONTRIBUTING.md`](./CONTRIBUTING.md) has the setup, the stack and the rules, and [`DESIGN.md`](./DESIGN.md) the design system.

Dittosaur was called Pigmento up to version 0.2.0. If you used it then, [here is how to move over](./docs/coming-from-pigmento.md).

## Licence

[MIT](./LICENSE). Icon data from other projects is listed in [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md).
