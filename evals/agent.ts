import { spawn } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { ourCommand, type Setup, type Workspace } from "./workspace";

export type AgentRun = {
  model: string;
  answer: string;
  problem: string | null;
  turns: number;
  seconds: number;
  dollars: number;
  asked: { tool: string; input: unknown }[];
};
type Options = { model: string; dollars: number };
type Block = { type: string; name?: string; input?: unknown };
type Event = {
  type: string;
  subtype?: string;
  model?: string;
  message?: { content?: Block[] | string };
  result?: string;
  is_error?: boolean;
  num_turns?: number;
  duration_ms?: number;
  total_cost_usd?: number;
};

const MAX_MS = 15 * 60_000;
const OUR_TOOLS = "mcp__dittosaur__";
const CODING_TOOLS = "Bash,Read,Edit,Write,Glob,Grep,Task,ToolSearch";
const SETTINGS = {
  sandbox: {
    enabled: true,
    failIfUnavailable: true,
    autoAllowBashIfSandboxed: true,
    allowUnsandboxedCommands: false,
    network: { allowedDomains: [], strictAllowlist: true },
  },
};

const outsideClaude = () =>
  Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !name.startsWith("CLAUDE")),
  ) as NodeJS.ProcessEnv;

function flags({ home }: Workspace, setup: Setup, { model, dollars }: Options): string[] {
  const [command, ...args] = ourCommand("scripts/dittosaur.ts", "mcp");
  const server = { command, args, env: { DITTOSAUR_HOME: home } };
  const servers = setup === "dittosaur" ? { dittosaur: server } : {};
  return [
    ...["--model", model, "--max-budget-usd", String(dollars)],
    ...["--output-format", "stream-json", "--verbose", "--no-session-persistence"],
    ...["--setting-sources", "project", "--settings", JSON.stringify(SETTINGS)],
    ...["--strict-mcp-config", "--mcp-config", JSON.stringify({ mcpServers: servers })],
    ...["--permission-mode", "acceptEdits", "--allowedTools", `${OUR_TOOLS}*`],
    ...["--tools", CODING_TOOLS],
  ];
}

export async function runAgent(
  workspace: Workspace,
  setup: Setup,
  options: Options,
): Promise<AgentRun> {
  const child = spawn("claude", ["-p", ...flags(workspace, setup, options)], {
    cwd: workspace.root,
    env: { ...outsideClaude(), CLAUDE_CODE_DISABLE_AUTO_MEMORY: "1" },
    timeout: MAX_MS,
  });
  child.stdin.end(workspace.prompt);
  const chunks: Buffer[] = [];
  const errors: Buffer[] = [];
  child.stdout.on("data", (chunk: Buffer) => chunks.push(chunk));
  child.stderr.on("data", (chunk: Buffer) => errors.push(chunk));
  await new Promise((done, fail) => child.on("close", done).on("error", fail));
  const log = Buffer.concat(chunks).toString();
  await writeFile(join(workspace.root, "../transcript.jsonl"), log);
  return readRun(log, Buffer.concat(errors).toString());
}

export function readRun(log: string, errors: string): AgentRun {
  const events = log
    .split("\n")
    .filter((row) => row.startsWith("{"))
    .map((row) => JSON.parse(row) as Event);
  const start = events.find(({ type, subtype }) => type === "system" && subtype === "init");
  const end = events.findLast(({ type }) => type === "result");
  const failed = !end || end.is_error === true || end.subtype !== "success";
  return {
    model: start?.model ?? "unknown",
    answer: end?.result ?? "",
    problem: failed ? (end?.subtype ?? (errors.trim().slice(0, 300) || "stopped early")) : null,
    turns: end?.num_turns ?? 0,
    seconds: Math.round((end?.duration_ms ?? 0) / 1000),
    dollars: end?.total_cost_usd ?? 0,
    asked: events.flatMap(({ message }) => callsIn(message?.content)),
  };
}

function callsIn(content: Block[] | string | undefined): AgentRun["asked"] {
  if (!Array.isArray(content)) return [];
  return content
    .filter(({ type, name }) => type === "tool_use" && name?.startsWith(OUR_TOOLS))
    .map(({ name = "", input }) => ({ tool: name.slice(OUR_TOOLS.length), input }));
}
