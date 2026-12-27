import { z } from "zod";
import { fail, ok } from "@/lib/api/response";
import { getDb } from "@/lib/db/client";
import { getSource } from "@/lib/db/queries/sources";
import { paletteOf } from "@/lib/indexer/palette";
import { ProjectError } from "@/lib/projects";

const Query = z.object({ sourceId: z.coerce.number().int().positive() });

export async function GET(req: Request) {
  const parsed = Query.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) return fail("sourceId required", 400);
  const db = getDb();
  const source = getSource(db, parsed.data.sourceId);
  if (!source) return fail("source not found", 404);
  try {
    const palette = await paletteOf(db, source);
    return palette ? ok(palette) : fail("the colours could not be read", 500);
  } catch (err) {
    if (err instanceof ProjectError) return fail(err.message, 400);
    throw err;
  }
}
