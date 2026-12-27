import { z } from "zod";
import { fail } from "@/lib/api/response";
import { getDb } from "@/lib/db/client";
import { listThumbs } from "@/lib/db/queries/stock";
import { packThumbs } from "@/lib/wall/pack-thumbs";

const Query = z.object({ sourceId: z.coerce.number().int().positive() });

export function GET(req: Request) {
  const parsed = Query.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) return fail("sourceId required", 400);
  return new Response(packThumbs(listThumbs(getDb(), parsed.data.sourceId)), {
    headers: { "Content-Type": "application/octet-stream", "Cache-Control": "no-store" },
  });
}
