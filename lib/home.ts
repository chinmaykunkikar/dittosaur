import { homedir } from "node:os";
import { join } from "node:path";

const homeNamed = (folder: string): string =>
  process.env.DITTOSAUR_HOME ?? process.env.PIGMENTO_HOME ?? join(homedir(), folder);

export const dittosaurHome = (): string => homeNamed(".dittosaur");

export const pigmentoHome = (): string => homeNamed(".pigmento");
