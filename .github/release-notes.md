When no icon is a sure match, your coding agent now hears which files come closest. Icons that used to show up blank are drawn.

### Install

On a Mac with Apple silicon, or on x64 Linux, without Node:

```sh
curl -fsSL https://dittosaur.pages.dev/install | sh
```

On anything else, with Node 24 or newer:

```sh
npx dittosaur
```

There is a demo in the browser at [dittosaur.pages.dev](https://dittosaur.pages.dev/try/).

Already have it? Run the same command again. Your projects and choices stay.

### What's new in 0.4.1

- **The closest files, when nothing is a sure match.** When an agent searches with a word that none of your icons match, it used to hear only that, plus the advice to search again with a drawing. Now it also gets up to five files whose shape comes closest to that word, and is told to open them before adding another icon.
- **No more blank icons.** Some SVG files have no colour of their own, because the project's CSS paints them. Those are now drawn in ink, so you can see them and find them by shape. Icons that were blank are drawn again the next time you open the project.
- **Two downloads fewer.** The installer no longer covers Intel Macs and ARM Linux. On those, use `npx dittosaur`.

### Good to know

- Coming from a version before 0.4.0? The first time you open a project, it takes a few seconds to work out what your icons show. Until then a word finds file names only.
- A shape is a hint: some words point at an icon that only looks similar.
- It needs Node 24, unless you use the installer.
- It compares files. Icons drawn inside a component, or taken from a package such as `lucide-react`, are counted but not compared.
- Dittosaur never changes your images or code itself.
- On phones the list of new files isn't shown yet.
- This version has not been tried on Windows. Please open an issue if something fails.
