import { z } from "zod";
import { fail, ok } from "@/lib/api/response";
import { loadOwnConfig } from "@/lib/config/load";
import { getDb } from "@/lib/db/client";
import { getSource } from "@/lib/db/queries/sources";
import { readIfChanged } from "@/lib/indexer/refresh";
import { isRunActive } from "@/lib/indexer/run-registry";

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
    await readIfChanged({ db, source, config, withCode: body.data.withCode });
    return ok({ source, isReading: isRunActive(db, source.id) });
  } catch (err) {
    return fail(err instanceof Error ? err.message : String(err), 400);
  }
}
