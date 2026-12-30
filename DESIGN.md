# Dittosaur design system

Approved 2026-12-24. Tokens are defined once, in `app/theme.css` under `@theme`; this file says how to use them.

## The idea

Dittosaur answers one question: do we already have this icon, picture or colour? The whole app is one page that goes from many to one to a comparison.

1. **Narrow down.** Every image in the project is on one wall. Typing a name or giving a picture dims the rest and brings the matches forward.
2. **Pick.** Choosing one shows its copies, other sizes and styles, look-alikes and similar names, and where the code uses it.
3. **Compare.** The two icons are printed on top of each other in two inks. What they share turns dark; what differs stays in colour.

It has to be usable before it is clever. Anything that slows down finding or picking an icon goes, however nice it looks.

## Icons and pictures

An icon is one simple symbol. A picture is everything else: illustrations, photos, screenshots, banners and backgrounds. They are different questions, so they never mix.

- They have a tab each above the wall, and Colours is the third, with the same size and a count from the start. Search, filters, counts and look-alikes stay inside the one that is open. Pasting an image opens the tab it belongs to.
- Icons are compared by shape and laid over each other. Pictures are compared as whole images, so a resized, cropped or recoloured copy is still found, and shown side by side with their dimensions and file size.
- Say "icon" on one tab and "picture" on the other. Say "image" only when it means both.
- `lib/match/kind.ts` decides. File size alone can't: a one-shape icon is often saved at 512px, and a detailed drawing at 72px. It will be wrong at the edges, mostly for large logos, so a search always says how many matches the other tab has.

## Colours

A main tab since 2026-12-30, beside Icons and Pictures. It opens with "Paste a colour" and works the same way: the wall on the left, one answer on the right. The bar, the tabs and the panel stay where they are from tab to tab.

- The wall is a treemap: a tile for each colour, bigger the more it is used, grouped by family and ordered from light to dark. Pale tiles get a thin edge. What isn't part of the answer fades; nothing moves.
- The first time in a project, the colours come in as a curtain: one stripe for each drops over the icons, then the stripes fold into their tiles. If the colours are still being read, a grey curtain hangs over the icons and the panel says so; the colours fall from where it hangs. There is no other loading screen.
- Pasting a colour on any tab opens Colours with the answer. The two colours sit side by side with no line between them, so the eye can check the claim.
- The answer names the token to copy and says how often each name is used for text, background, border and icons. If the colour only exists see-through, in dark mode or in one theme, the title says that and there is nothing to copy.
- Four labels, always the same words: Token, Drifting, Hard-coded, Used once. No scores and no grades.
- "Worth fixing" lists missing names, places that skip the token, repeated tokens, and tokens with no reference. A row that is hidden has nothing in it. Everything starts ticked; an unticked row fades only its colour, so the text stays readable.
- "Merge them" slides each drifting colour into its token and counts what is gone. The count says nothing has changed in the code yet, and the plan is already copied.
- Say "you can't see where one ends", not a colour distance. Say "no reference found", and that another project could still use it.
- Labels on a swatch are pure black or white, whichever has more contrast. It is the only place that uses them.

## Colour

- White paper, soft warm greys and near-black ink. The colour on screen comes from the project's own icons.
- `yours` (orange) and `theirs` (blue) appear only in the icon overlay, in the dots that label it, in the mark (two dinosaurs, one in each ink, dark where they share a body) and in the two t's of the name, `Wordmark`. `theirs` also frames matches on the wall, because both mean "what the project has".
- `accent` is ink. Labels and the notes of the tour are ink too, because they float over the project's own colours. Use it for the chosen tile, the main button (one at a time), a filter that is on, and focus.
- The certain verdicts ("already has it", "very like it") sit on ink. The unsure ones ("may have it") sit on `sunken-2`. "No clear match" has no band.
- `ok`, `warn` and `danger` are for indexing, merges and errors. Pair them with words, never colour alone.
- White or very light icons are shown on an ink square, on the wall, on tiles and in the details.
- Light mode only for now.

## Type

Familjen Grotesk for everything, 500 by default and 700 for headings, counts and buttons. System monospace for paths and line numbers. Sizes run from `text-2xs` (12px) to `text-hero` (72px); body is 15px. `text-hero` is only for the question itself, and `text-count` only for the number at the end of tidying up.

## Shape and depth

Square corners. One-pixel `border` lines between regions. Chosen and focused things get a two-pixel ink edge inside their box, so nothing moves. Only what floats casts a shadow: menus, dialogs, the notes of the tour, and the sheet on a phone.

## The wall

- One canvas draws every image, so 10,000 stay smooth. Order comes from the index: coloured icons by hue, then the rest by shape, so neighbours look alike.
- Pointing at an icon enlarges it where it is. Neighbours move aside by less than half a cell, so the icon under the pointer never changes. A small label above it gives the name, folder, dimensions and number of uses. It never covers the icon itself.
- Up to 160 matches open as tiles that fly from their place on the wall. More than that stay lit on the wall.
- When files change, the wall is drawn again with the new ones. It waits until nobody has moved the pointer or pressed a key on the wall or the panel for two seconds, and keeps the place of whoever was there.
- Clicking empty space closes what is open, as `Esc` does. With only a search or a pasted icon on screen, it does nothing.
- What a filter or a search leaves lit gets a blue frame, because an icon that is light grey itself looks the same as a faded one.

## The panel

Icons, Pictures and Colours share one layout: the wall on the left, a panel on the right that starts under the name and runs to the bottom. It never opens or closes, so the wall keeps its width and its icons stay where they are. (Details opened beside the icon from 2026-12-27 to 2026-12-30. They made people look in a new place every time.)

- With nothing chosen it is the question itself, "Paste an icon", with a button for a file, what is new, and four icons to try. It says "Looking…" and what went wrong in the same place.
- Clicking an icon shows its details there. Nothing on the wall fades or moves, so the next icon is one click away. What is in the panel changes at once, without a flight.
- Details hold, in this order: the image, the name, the file's facts, its path with a small "Copy path" under it, what is similar, and where it is used. The main button is "Show similar", with the count when it is known. With nothing similar there is no button, only a line that says so. Copying is never the main action.
- Similar icons and the answer for a pasted one put tiles over the wall and the comparison in the panel: the verdict, the overlay, the file and its uses.
- The lists of duplicates and unreferenced images are in the panel too. An image from a list opens on top of it, and the row above the panel leads back. That row does what `Esc` does and says where it goes.
- On a phone there is no room for a panel. The wall fills the page, "Paste an icon" is a line along the bottom, and the rest is a sheet of at most 52% of the height. The wall scrolls so the icon stays above it.

## What is new

The start of the panel lists the images that came in since the last day someone looked: "New today", "New since Monday". The list is for noticing a copy while it is still easy to take out, so a row says what the new file looks like, and "Compare" lays the two over each other.

- An image is new when Dittosaur first saw its path. Editing, moving or renaming a file doesn't make it new. A copy does.
- The list stays the same for the whole day, also after a reload. Tomorrow it starts again. With nothing new it isn't there.
- Copies come first, then the latest. Three rows, and "Show all" for the rest.
- No badges, streaks or reminders. The page only says what changed.

## The first visit

Four notes, one at a time, each about something to do: paste an icon, read the answer, click any icon, look at the duplicates. The first one runs a real check with a star, so the answer comes before the explanation.

- A note is an ink box with an arrow, and the dinosaur stands on it. It points at the thing it is about and never covers it. The page isn't dimmed and everything keeps working.
- Doing the thing counts as reading the note. A note waits while something else is open, and leaves as soon as someone does what it says.
- "Skip" and `Esc` end the tour for good in that browser. Until then it goes on where it was, after a reload and in another project. "Show me around" starts it again: in the project menu, and in the black bar of the demo.
- A note says only what is true in this project. With no match it talks about the nearest shapes, and with no duplicates the last note is left out.
- Four notes is the limit. Colours, the keyboard and the coding agent are not part of it.

## While it reads

- The wall opens as soon as the images are read. A line at the bottom left says the code is still being read, and uses say "still reading the code" until it is done. Never show a zero that isn't final.
- The overlay lines up on the part of a screenshot that matched. The answer says what was left out.
- When nothing matches, say what was checked and what couldn't be: icons drawn in code, and icon packages.
- A use is a row with the file, the line number and the line itself.

## Paths

- The path under a file's name is the way the code writes it. If that differs from where the file is, the file's own path comes further down with its own link.
- The line under the name says what the file is: format, dimensions and file size. A value that isn't known is left out.
- A new file gets one suggested place, with the reason in one line ("6 of the 10 nearest SVG files without colour are in this folder"). If the neighbours don't agree, say nothing.
- "Copied" appears only on the control whose path was copied.

## Cleaning up duplicates

A round over the whole page, one set at a time. The user decides, their agent changes the code, Dittosaur reads it again.

- Say "duplicates" for the files and "delete" for what happens to them. "Undo" is the only word for taking a choice back, and what is copied for the agent is always "instructions".
- One question per screen: "Which one stays?" The best guess is already chosen, so `Enter` is enough. The panel shows every line that will change, before the decision.
- "Pick the best" settles all likely sets at once and goes to the hand-over, where one click takes it back. It never touches sets that may be separate on purpose.
- Sets that are probably separate on purpose come last and ask "Separate on purpose?". The best guess is chosen there too, and `S` leaves them apart.
- Keeping one folds the others into it. Leaving them apart moves them apart. A key pressed during a move finishes the move and counts.
- The hand-over has two steps, copy and check, and only the next one is ink. After a check, what doesn't match comes first.
- The ending closes the gaps on the wall and counts what is gone. The count comes from reading the code again, never from what was planned.
- No points, streaks or praise. The smaller wall is the reward.

## Adding a project

Dittosaur finds the projects; nobody should have to type a path. One field, one list, and the first row is ready for `Enter`.

- Projects beside one you already have come first, then the last used. The row says when, so the order explains itself.
- The same field takes a path and completes it. A plain folder ends in a slash and is stepped into; a project is added.
- Nothing is read before Dittosaur knows it is a project. If the folder holds others, it says how many and lists them. If nothing says it is one, it says what it looked for. Adding it all the same takes a second click.
- There is no name to fill in. It is the folder's name.

## Motion

Everything runs at 60fps or better: only transform, opacity and canvas drawing move. The one exception is an answer under Questions on the website, which opens by height. With reduced motion on, things appear in place.

Two speeds:

- **What people do all day is quick.** Entrances take 160 to 200ms, exits 120ms, and nothing waits before it responds. Names are readable at once; only the icon beside them flies. Arrow keys swap what is shown in place, without movement. Buttons shrink to 97% while pressed (the `press` utility).
- **What happens once may show off.** The first look at a project (1.4s), the curtain of its colours (1.7s) and the match that leaves the wall for your icon (0.56s) take their time, because they show where something came from. The first look and the curtain play once per project, and any click or key ends them. The curtain plays again only when the colours took so long that it was already hanging.

Nothing that comes and goes may resize the wall. "Checking for changes" slides up over the bottom left corner of the wall. In a window narrower than 641px it takes a row of its own.

The curves are tokens in `app/theme.css`, and `lib/motion.ts` has the same ones for scripts. A test keeps the two equal.

On the wall, one frame marks the icon under the pointer. It keeps its size and glides from icon to icon, stretching a little on the way, while the icon it leaves shrinks by as much as the next one grows. What is under the pointer is picked at once, so a click never waits for the frame.

## Words

Plain and short. Say what was found and what to do next: "n8n may have it. This one comes closest. Check it before you add yours." Say "no reference found", never "unused": the code could load a file some other way. A project name longer than 18 characters becomes "the project" in sentences.

## Keyboard

| Key | Does |
|---|---|
| Any letter, `⌘K` | Goes to the search field |
| Arrows | Move between icons or tiles |
| `Enter` | On the wall: shows the details of the icon. On a tile: goes into the details |
| `Tab` | From the wall, goes into the panel |
| `Esc` | Lets go of the icon that was picked on the wall. Otherwise goes straight to every image, or every colour, however many steps in. "Back" goes one step |
| `S`, `⌫` | While tidying up: leaves a set separate, takes the last choice back |
| `⌘V` | Checks the picture, SVG code or colour on the clipboard |

Text meets WCAG AA (4.5:1). Every control has a visible focus edge and a name. Results are announced through a status line.

## The website

`site/` uses the same tokens, type and square corners, at poster size.

- One stage and one text. The project's own icons are on the stage from start to end: they never leave, they only change places. The text beside it (under it on a phone) scrolls like any page, and is always there and readable, however fast someone scrolls. Nothing on the page waits for the stage.
- The two inks carry the page. Orange is what you bring: your icon, your word. Blue is what the project has. Where both meet, ink. So the stage turns orange for the search and blue for the agent, and at the end the icons build the mark itself.
- Everything that looks like the product is the product, running on Ghost's files. No drawn mock-ups, no made-up numbers.
- The first screen is for someone who came from a post, knows nothing and leaves after ten seconds. What to tap, the stage and the answer all fit on it, on a phone too, and one icon is already answered. The terminal command is left out on phones.
- Every place the icons take shows what the text beside it says. They open round your icon and the one it matches; five crosses come forward; the copies, laid over each other, then the pair being decided; the hits for a word; a laptop with a window open, a question mark, the logo. A new section needs its own place, not a new effect.
- Icons move on springs that settle without a bounce, and turn round from wherever they are when someone scrolls on. While someone flies past several sections the stage keeps its picture, and changes once when they slow down (`pace.ts`). In the hero one thing moves at a time: the icons open, the match comes forward in blue, then your icon slides in and lands on it.
- With reduced motion nothing travels: the icons fade in at their new places.
- The page scrolls plainly: no snapping, no scroll library. The bar with the name and the links stays at the top: over the text on a wide window, above the stage on a phone.
- A section is a title, one or two short sentences and the thing itself. Words in a title get colour only when the picture beside them has the same colour for the same reason: "you have" is blue beside the blue crosses, "own words" is orange on the orange stage (`Stress`). "Duplicates" is printed twice, like the icons beside it (`Twice`), and nothing else on the page is. Every other title is plain ink.
- What moves by itself rests four seconds after the last scroll or pointer.
- The picture in a link preview says the problem and shows an answer, because many people see only that. `/try/` has its own. No company logos in them.
- The window on the laptop has the three lights of a Mac window, as the first three tiles of its top row: the project's own cross, minus and expand icons on red, yellow and green. Those three colours (`--light-*`) are for that window only.
- Its own sizes (`text-opening`, `text-title`, `text-lead`) are in `site/app/globals.css`.

## Sizes

| Window | Layout |
|---|---|
| 1241px and up | 64px bar, wall, panel of 400px |
| 1001px | Panel of 360px |
| 641px | Panel of 340px; the search field takes a second row |
| Phones | Bar and wall; details and lists are a sheet of at most 52% of the height. The panel of Colours and the clean-up round is under the wall |

Below 780px of height the image and the overlay shrink, so the file and its path stay in view.
