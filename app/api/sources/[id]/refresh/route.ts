import { z } from "zod";
import { fail, ok } from "@/lib/api/response";
import { loadOwnConfig } from "@/lib/config/load";
import { getDb } from "@/lib/db/client";
import { getSource } from "@/lib/db/queries/sources";
import { readIfChanged } from "@/lib/indexer/refresh";
import { ProjectError } from "@/lib/projects";

const Params = z.object({ id: z.coerce.number().int().positive() });
const Body = z.object({ withCode: z.boolean() });

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const params = Params.safeParse(await ctx.params);
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!params.success || !body.success) return fail("bad id or body", 400);
  const db = getDb();
  const source = getSource(db, params.data.id);
  if (!source) return fail("source not found", 404);
  try {
    const config = await loadOwnConfig(source.root);
    const run = await readIfChanged({ db, source, config, withCode: body.data.withCode });
    run?.promise.catch(() => {});
    return ok(source);
  } catch (err) {
    if (err instanceof ProjectError) return fail(err.message, 400);
    throw err;
  }
}
