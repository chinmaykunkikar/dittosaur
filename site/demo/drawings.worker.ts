import { readDrawings } from "./drawings";

readDrawings().then(
  (drawings) => self.postMessage(drawings),
  () => self.postMessage(null),
);
