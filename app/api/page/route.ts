import { ok } from "@/lib/api/response";

export const dynamic = "force-dynamic";

export function GET() {
  return ok({ pid: process.pid, version: process.env.DITTOSAUR_VERSION ?? null });
}
