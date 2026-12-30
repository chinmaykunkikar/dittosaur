import { execFile } from "node:child_process";
import { appendFile, copyFile, mkdir, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { promisify } from "node:util";
import { type Changes, changesFrom } from "./changes";
import type { Task } from "./tasks";

export const SETUPS = ["nothing", "one line", "dittosaur"] as const;
export type Setup = (typeof SETUPS)[number];
export type Workspace = { root: string; home: string; start: string; prompt: string };

const ONE_LINE =
  "\nBefore you add an icon, an image or a colour, check whether this project already has one like it.\n";
const OURS = resolve(import.meta.dirname, "..");
const TSX = [join(OURS, "node_modules/.bin/tsx"), "--tsconfig", join(OURS, "tsconfig.json")];
export const FOLDERS = { ghost: "Ghost", calypso: "wp-calypso" };
const MAX_OUTPUT = 64_000_000;
const DIFF = ["diff", "--cached", "--no-renames", "--src-prefix=a/", "--dst-prefix=b/"];

const run = promisify(execFile);

export const ourCommand = (script: string, ...args: string[]) => [
  ...TSX,
  join(OURS, script),
  ...args,
];

async function git(root: string, ...args: string[]): Promise<string> {
  const who = ["-c", "user.name=evals", "-c", "user.email=evals@localhost"];
  const { stdout } = await run("git", ["-C", root, ...who, ...args], { maxBuffer: MAX_OUTPUT });
  return stdout;
}

export const commitOf = async (root: string) => (await git(root, "rev-parse", "HEAD")).trim();

export async function prepare(
  checkout: string,
  folder: string,
  setup: Setup,
  task: Task,
): Promise<Workspace> {
  const root = join(folder, FOLDERS[task.project]);
  const home = join(folder, "home");
  await mkdir(home, { recursive: true });
  await run("git", ["clone", "-q", `file://${checkout}`, "--depth", "1", root]);
  await git(root, "remote", "remove", "origin");
  await rm(join(root, ".claude"), { recursive: true, force: true });
  if (task.seed) await plant(root, task.seed);
  const prompt = await setUp(setup, task, root, home);
  await git(root, "add", "-A");
  await git(root, "commit", "-q", "-m", "Start");
  return { root, home, start: await commitOf(root), prompt };
}

async function plant(root: string, { copy, write }: NonNullable<Task["seed"]>): Promise<void> {
  const [to, file] = [join(root, copy.to), join(root, write.path)];
  await Promise.all([to, file].map((path) => mkdir(dirname(path), { recursive: true })));
  await copyFile(join(root, copy.from), to);
  await writeFile(file, write.text);
}

async function setUp(setup: Setup, task: Task, root: string, home: string): Promise<string> {
  if (setup === "one line") await appendFile(join(root, "AGENTS.md"), ONE_LINE);
  if (setup !== "dittosaur") return task.prompt;
  await ours(root, home, "scripts/dittosaur.ts", "init");
  await ours(root, home, "scripts/dittosaur.ts", "source", "add", root);
  await ours(root, home, "scripts/dittosaur.ts", "index");
  if (!task.merge) return task.prompt;
  return ours(root, home, "evals/brief.ts", ...task.merge.map(({ keep }) => keep));
}

async function ours(cwd: string, home: string, script: string, ...args: string[]) {
  const [command = "", ...rest] = ourCommand(script, ...args);
  const env = { ...process.env, DITTOSAUR_HOME: home };
  const { stdout } = await run(command, rest, { cwd, env, maxBuffer: MAX_OUTPUT });
  return stdout;
}

export async function readChanges({ root, start }: Workspace) {
  await git(root, "add", "-A");
  const [nameStatus, patch] = await Promise.all([
    git(root, ...DIFF, "--name-status", start),
    git(root, ...DIFF, "-U0", start),
  ]);
  const changes: Changes = changesFrom(nameStatus, patch);
  return { changes, patch };
}
