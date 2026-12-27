import { Checked } from "./Checked";
import { FileActs, FileHead, FileMore } from "./FileCard";
import { NewFile } from "./NewFile";
import { Overlay } from "./Overlay";
import { answerIn, Headline, keyOf, type PanelProps, Portrait, Sides, useTakeOff } from "./Panel";
import { SideBySide } from "./SideBySide";

const COLUMN =
  "min-h-0 min-w-0 px-6 py-4.5 low:py-2.5 wide:overflow-auto [scrollbar-color:var(--color-border)_transparent] [scrollbar-width:thin]";

export function Strip(props: PanelProps) {
  const { scene, stock, reach, origin } = props;
  const { kind, view, laid, chosen, inks } = scene;
  const takeOff = useTakeOff(props);
  const { halves, place, isUnsure, isOpened } = answerIn(scene);
  const checked = isUnsure ? (
    <div className="mt-4 text-sm text-text-3 first:mt-0">
      <Checked stock={stock} kind={kind} reach={reach} />
    </div>
  ) : null;
  return (
    <section
      aria-label="Details"
      data-strip
      key={keyOf(view)}
      className="sticky top-15 z-1 low:min-h-58 -mx-5 mb-4 grid grid-cols-[21rem_minmax(0,1fr)] border-y border-border bg-sunken [@media(max-height:560px)]:static"
    >
      <div className="border-r border-border bg-surface">
        {inks ? <Overlay inks={inks} takeOff={takeOff} /> : null}
        {halves.length > 0 ? <SideBySide halves={halves} /> : null}
        {!inks && chosen && halves.length === 0 ? (
          <Portrait
            key={chosen.id}
            item={chosen}
            from={() => (view.type === "pick" ? origin(chosen.id) : null)}
          />
        ) : null}
        {inks?.theirs && chosen ? <Sides scene={scene} chosen={chosen} /> : null}
        {inks && !chosen ? (
          <p className="grid h-16.5 place-items-center border-t border-border px-4 text-sm text-text-3">
            {laid.groups?.length ? "Pick one below to lay it over yours" : null}
          </p>
        ) : null}
      </div>
      <div className="relative min-h-0">
        <div className="absolute inset-0 overflow-auto wide:grid wide:grid-cols-2 wide:grid-rows-[auto_minmax(0,1fr)] wide:overflow-hidden">
          <div className="wide:col-span-2 low:[&_h2]:text-2xl low:[&_p]:mt-1 low:[&>div]:py-2.5">
            <Headline {...props} />
          </div>
          <div className={COLUMN}>
            {chosen ? <FileHead item={chosen} /> : null}
            {chosen ? (
              <div className="mt-3.5">
                <FileActs {...props} item={chosen} similar={isOpened ? null : "Show similar"} />
              </div>
            ) : null}
            {!chosen && place ? <NewFile {...props} place={place} alone bare /> : null}
            {!chosen && !place ? checked : null}
          </div>
          <div className={COLUMN}>
            {chosen ? <FileMore {...props} item={chosen} /> : null}
            {chosen && place ? (
              <div className="mt-4">
                <NewFile {...props} place={place} alone={false} bare />
              </div>
            ) : null}
            {chosen || place ? checked : null}
          </div>
        </div>
      </div>
    </section>
  );
}
