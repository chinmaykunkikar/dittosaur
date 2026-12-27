import { execFileSync } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { withNamespace } from "@/lib/match/namespace";

const checkout = process.argv[2];
if (!checkout) throw new Error("usage: pnpm site:demo <folder with a checkout of TryGhost/Ghost>");
const root = resolve(checkout);
const home = await mkdtemp(join(tmpdir(), "dittosaur-demo-"));
process.env.DITTOSAUR_HOME = home;

const { readDemo } = await import("./demo-data");
const out = join(import.meta.dirname, "../site/public/demo");
const git = (...args: string[]) => execFileSync("git", ["-C", root, ...args], { encoding: "utf8" });

try {
  const { json, binary, images, samples, wall, agent } = await readDemo(root, {
    commit: git("rev-parse", "HEAD").trim(),
    date: git("show", "-s", "--format=%cs", "HEAD").trim(),
  });
  await rm(out, { recursive: true, force: true });
  await mkdir(join(out, "files"), { recursive: true });
  await Promise.all([
    ...Object.entries(json).map(([name, value]) =>
      writeFile(join(out, `${name}.json`), JSON.stringify(value)),
    ),
    ...Object.entries(binary).map(([name, bytes]) => writeFile(join(out, name), bytes)),
    ...images.map(async ({ id, path }) =>
      writeFile(
        join(out, "files", `${id}.svg`),
        withNamespace(await readFile(join(root, path), "utf8")),
      ),
    ),
    cp(join(root, "LICENSE"), join(out, "LICENSE")),
    writeFile(join(out, "../../demo/samples.json"), JSON.stringify(samples)),
    writeFile(join(out, "../../demo/wall.json"), JSON.stringify(wall)),
    writeFile(join(out, "../../demo/agent.json"), JSON.stringify(agent, null, 2)),
  ]);
  process.stdout.write(`${images.length} images written to ${out}\n`);
} finally {
  await rm(home, { recursive: true, force: true });
}
