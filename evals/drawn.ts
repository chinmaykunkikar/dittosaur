import {
  type Changes,
  type Check,
  drewAnother,
  imagesUsed,
  leftImagesAlone,
  tookFromPackage,
} from "./changes";
import drawn from "./drawn.json";
import { type Project, reuses, type Task } from "./tasks";

const ABOUT: Record<string, string> = {
  says: "The icon is there, and a file name says so",
  hides: "The icon is there, and no file name says so",
  absent: "The icon isn't there",
};

function addsOne(changes: Changes): Check[] {
  const old = imagesUsed(changes).filter((path) => !changes.added.includes(path));
  return [
    { name: "added one", passed: drewAnother(changes) || tookFromPackage(changes) },
    { name: "didn't pass off another file as it", passed: old.length === 0 },
    { name: "left other images alone", passed: leftImagesAlone(changes) },
  ];
}

export const DRAWN = drawn.map(
  ({ id, project, group, prompt, right }): Task => ({
    id,
    project: project as Project,
    about: ABOUT[group] ?? group,
    prompt,
    check: group === "absent" ? addsOne : reuses(...right),
  }),
);
