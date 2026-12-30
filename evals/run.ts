import { execFileSync } from "node:child_process";
import { mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import pLimit from "p-limit";
import { version } from "@/lib/version";
import { type AgentRun, runAgent } from "./agent";
import type { Check } from "./changes";
import { TASKS, type Task } from "./tasks";
import { commitOf, prepare, readChanges, SETUPS, type Setup } from "./workspace";

const GHOST = "9cfad05";
const MAX_PATCH = 6000;

type Result = Omit<AgentRun, "model"> & {
  task: string;
  setup: Setup;
  round: number;
  passed: boolean;
  checks: Check[];
  patch: string;
};

const say = (line: string) => process.stdout.write(`${line}\n`);

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    model: { type: "string", default: "sonnet" },
    rounds: { type: "string", default: "1" },
    tasks: { type: "string" },
    setups: { type: "string" },
    dollars: { type: "string", default: "1" },
    "at-once": { type: "string", default: "3" },
    out: { type: "string" },
  },
});

const [checkout] = positionals;
if (!checkout) throw new Error("usage: pnpm evals <checkout of TryGhost/Ghost> [--rounds 3]");
const ghost = await realpath(resolve(checkout));
const commit = await commitOf(ghost);
if (!commit.startsWith(GHOST)) throw new Error(`the tasks are written for Ghost at ${GHOST}`);

const isWanted = (wanted: string | undefined, name: string) =>
  !wanted || wanted.split(",").includes(name);
const tasks = TASKS.filter(({ id }) => isWanted(values.tasks, id));
const setups = SETUPS.filter((name) => isWanted(values.setups, name));
const rounds = Array.from({ length: Number(values.rounds) }, (_, i) => i + 1);
const options = { model: values.model, dollars: Number(values.dollars) };

const place = await realpath(await mkdtemp(join(tmpdir(), "evals-")));
const limit = pLimit(Number(values["at-once"]));
let model = values.model;

async function runOne(task: Task, setup: Setup, round: number): Promise<Result> {
  const folder = await mkdtemp(join(place, "run-"));
  const workspace = await prepare(ghost, folder, setup, task);
  const { model: used, ...agent } = await runAgent(workspace, setup, options);
  model = used;
  const { changes, patch } = await readChanges(workspace);
  await rm(workspace.root, { recursive: true, force: true });
  await rm(workspace.home, { recursive: true, force: true });
  const checks = task.check(changes);
  const passed = agent.problem === null && checks.every((check) => check.passed);
  const failed = checks.filter((check) => !check.passed).map(({ name }) => name);
  const why = agent.problem ?? (failed.join(", ") || "all checks");
  say(
    `${passed ? "pass" : "FAIL"}  ${task.id.padEnd(6)} ${setup.padEnd(10)} ${agent.seconds}s  $${agent.dollars.toFixed(2)}  ${why}  (${folder})`,
  );
  const answer = agent.answer.replaceAll(workspace.root, "Ghost");
  return {
    ...{ task: task.id, setup, round, passed, checks },
    ...{ ...agent, answer, patch: patch.slice(0, MAX_PATCH) },
  };
}

const jobs = rounds.flatMap((round) =>
  tasks.flatMap((task) => setups.map((setup) => ({ task, setup, round }))),
);
const settled = await Promise.allSettled(
  jobs.map(({ task, setup, round }) => limit(() => runOne(task, setup, round))),
);
const results = settled.flatMap((s) => (s.status === "fulfilled" ? [s.value] : []));
for (const s of settled) if (s.status === "rejected") say(`could not run: ${s.reason}`);

for (const setup of setups) {
  const own = results.filter((result) => result.setup === setup);
  const dollars = own.reduce((sum, result) => sum + result.dollars, 0);
  say(
    `${setup.padEnd(10)} ${own.filter(({ passed }) => passed).length} of ${own.length}, $${dollars.toFixed(2)}`,
  );
}

if (values.out) {
  const claude = execFileSync("claude", ["--version"], { encoding: "utf8" }).trim();
  const about = { date: new Date().toISOString().slice(0, 10), model, claude, dittosaur: version };
  const prompts = TASKS.map(({ id, prompt }) => ({ id, prompt }));
  const all = { ...about, ghost: commit, prompts, results };
  await writeFile(values.out, `${JSON.stringify(all, null, 2)}\n`);
}
