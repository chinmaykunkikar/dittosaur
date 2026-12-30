Search finds icons whose file name says something else, the page notices new files by itself, and Colours is a main tab.

### Install

On macOS and Linux, without Node:

```sh
curl -fsSL https://dittosaur.pages.dev/install | sh
```

With Node 24 or newer, on Windows too:

```sh
npx dittosaur
```

There is a demo in the browser at [dittosaur.pages.dev](https://dittosaur.pages.dev/try/).

Already have it? Run the same command again. Your projects and choices stay.

### What's new in 0.4.0

- **Search by what an icon shows.** "paperclip" finds `card-type-file.svg` if that is what it is drawn like. Files that have the name still come first. Coding agents get the same answers through `find_similar_asset`, and when a word finds nothing they are told to pass the drawing they want to add.
- **New files show up by themselves.** The page looks for changed images while it is open. "New since yesterday" lists what was added since the last day you looked, and says when one is an exact copy of a file you already had.
- **The answer is beside the wall again.** Details, lists and matches open in a panel on the right instead of a pop-up, so the icons stay in view.
- **Colours is a main tab**, next to Icons and Pictures. The colours are read in the background, so opening the tab rarely means waiting.
- An edited config file is picked up without a restart.

### Good to know

- The first time you open a project with this version, it takes a few seconds to work out what your icons show. Until then a word finds file names only.
- A shape is a hint: some words point at an icon that only looks similar.
- It needs Node 24, unless you use the installer.
- It compares files. Icons drawn inside a component, or taken from a package such as `lucide-react`, are counted but not compared.
- Dittosaur never changes your images or code itself.
- On phones the list of new files isn't shown yet.
- The Intel Mac download, and this version on Windows, have not been tried on real machines. Please open an issue if one fails.
