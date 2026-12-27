import { join } from "node:path";
import { defineConfig } from "drizzle-kit";
import { dittosaurHome } from "./lib/home";

export default defineConfig({
  schema: "./lib/db/schema.ts",
  out: "./lib/db/migrations",
  dialect: "sqlite",
  dbCredentials: {
    url: join(dittosaurHome(), "dittosaur.db"),
  },
  verbose: true,
  strict: true,
});
