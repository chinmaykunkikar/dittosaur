import { type Choice, type CopySet, withChoice } from "@/lib/tidy/status";
import { type DemoProject, type DemoUsages, demoJson, load } from "./data";
import { demoMatch, demoMeanings, demoSimilar } from "./match";

export class ApiError extends Error {
  readonly name = "ApiError";
  constructor(
    readonly status: number,
    readonly statusText: string,
    readonly path: string,
    message: string,
    readonly holds?: number,
  ) {
    super(message);
  }
}

type Answer = (id: number) => Promise<unknown>;
type Tidied = { hash: string; choice: Choice };

const choices = new Map<string, Choice>();

async function chosenSets(): Promise<CopySet[]> {
  const sets = await demoJson<CopySet[]>("sets");
  return sets.map((set) => withChoice(set, choices.get(set.hash) ?? "open"));
}

const ANSWERS: [RegExp, Answer][] = [
  [/^\/api\/stock\?/, async () => (await demoJson<DemoProject>("project")).images],
  [/^\/api\/known$/, demoMeanings],
  [/^\/api\/tidy\?/, chosenSets],
  [/^\/api\/colours\?/, () => demoJson("palette")],
  [/^\/api\/assets\/(\d+)\/similar$/, demoSimilar],
  [
    /^\/api\/assets\/(\d+)\/usages$/,
    async (id) => (await demoJson<DemoUsages>("usages"))[id] ?? [],
  ],
];

export async function apiGet<T>(path: string): Promise<T> {
  for (const [route, answer] of ANSWERS) {
    const found = route.exec(path);
    if (found) return (await answer(Number(found[1]))) as T;
  }
  throw new ApiError(404, "Not Found", path, "The demo can’t do that");
}

export async function apiBytes(_path: string): Promise<ArrayBuffer> {
  return (await load("/demo/thumbs.bin")).arrayBuffer();
}

export async function apiForm<T>(_path: string, body: FormData): Promise<T> {
  return (await demoMatch(body.get("file") as File)) as T;
}

export async function apiPost<T>(path: string, body: unknown): Promise<T> {
  if (path === "/api/tidy") {
    const { hash, choice } = body as Tidied;
    choices.set(hash, choice);
  }
  return null as T;
}

export function apiDelete<T>(path: string): Promise<T> {
  return Promise.reject(new ApiError(405, "Not Allowed", path, "The demo can’t do that"));
}
