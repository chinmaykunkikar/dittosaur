import { Act } from "../tidy/parts";
import { answerIn, Compared, Headline, keyOf, type SceneProps, useTakeOff } from "./Answer";
import { Checked } from "./Checked";
import { FileHead, FileMore } from "./FileCard";
import { NewFile } from "./NewFile";

const COLUMN =
  "min-h-0 min-w-0 px-6 py-4.5 low:py-2.5 wide:overflow-auto [scrollbar-color:var(--color-border)_transparent] [scrollbar-width:thin]";

export function Strip(props: SceneProps) {
  const { scene, stock, reach, onOpen } = props;
  const { kind, view, laid, chosen, inks } = scene;
  const takeOff = useTakeOff(props);
  const { place, isUnsure, isOpened } = answerIn(scene);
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
      className="sticky top-15 z-1 low:min-h-58 -mx-5 mb-4 grid grid-cols-[21rem_minmax(0,1fr)] border-y border-border bg-sunken short:static"
    >
      <div className="border-r border-border bg-surface">
        <Compared {...props} takeOff={takeOff} />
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
            {chosen ? <FileHead {...props} item={chosen} /> : null}
            {chosen && !isOpened ? (
              <Act onClick={() => onOpen(chosen)} className="mt-3.5 low:mt-2">
                Show similar
              </Act>
            ) : null}
            {!chosen && place ? <NewFile {...props} place={place} alone /> : null}
            {!chosen && !place ? checked : null}
          </div>
          <div className={COLUMN}>
            {chosen ? <FileMore {...props} item={chosen} /> : null}
            {chosen && place ? (
              <div className="mt-4">
                <NewFile {...props} place={place} alone={false} />
              </div>
            ) : null}
            {chosen || place ? checked : null}
          </div>
        </div>
      </div>
    </section>
  );
}
