import { getDb } from "@/lib/db/client";
import { saveChoice } from "@/lib/db/queries/decisions";
import { resolveRepoSource } from "@/lib/mcp/source";
import { mergeBrief } from "@/lib/tidy/brief";
import { listSets } from "@/lib/tidy/sets";
import { isUnfinished } from "@/lib/tidy/status";

const { source } = await resolveRepoSource();
const db = getDb();
for (const keep of process.argv.slice(2)) {
  const set = listSets(db, source).find(({ copies }) => copies.some(({ path }) => path === keep));
  if (!set || !saveChoice(db, source.id, set.hash, { keep })) {
    throw new Error(`${keep} is not in a set of copies`);
  }
}
process.stdout.write(mergeBrief(source.label, listSets(db, source).filter(isUnfinished)));
