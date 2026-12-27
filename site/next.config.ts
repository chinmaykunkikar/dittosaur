import { dirname } from "node:path";
import type { NextConfig } from "next";

const root = dirname(import.meta.dirname);

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  agentRules: false,
  outputFileTracingRoot: root,
  turbopack: {
    root,
    resolveAlias: {
      "@/lib/queries/client": "./demo/client.ts",
      "@/lib/search/preview": "./demo/preview.ts",
      "@/components/search/ProjectMenu": "./demo/ProjectMenu.tsx",
    },
  },
};

export default nextConfig;
