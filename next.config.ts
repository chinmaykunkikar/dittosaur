import type { NextConfig } from "next";

const packaging = process.env.DITTOSAUR_PACKAGE === "1";

const nextConfig: NextConfig = {
  serverExternalPackages: ["better-sqlite3", "jiti", "sharp"],
  turbopack: {
    root: import.meta.dirname,
  },
  ...(packaging
    ? {
        output: "standalone",
        distDir: ".next-package",
        outputFileTracingRoot: import.meta.dirname,
        outputFileTracingIncludes: { "/api/**": ["./lib/db/migrations/**"] },
      }
    : {}),
};

export default nextConfig;
