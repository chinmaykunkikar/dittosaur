import type { CodeFile } from "./usage";

export type Reach = { drawings: number; packages: { name: string; files: number }[] };

const HOLDS_MARKUP = /\.(tsx|jsx|ts|js|mjs|cjs|vue|svelte|astro|html?)$/i;
const DRAWING = /<svg[\s>]/i;
const PACKAGE =
  /(?:from|require\(|import\(?)\s*["'](lucide-[\w-]+|@lucide\/[\w-]+|@heroicons\/[\w-]+|react-icons|@tabler\/icons[\w-]*|@phosphor-icons\/[\w-]+|phosphor-react|@mui\/icons-material|@material-ui\/icons|@radix-ui\/react-icons|@fortawesome\/[\w-]+|feather-icons|react-feather|@ant-design\/icons|@remixicon\/[\w-]+|@hugeicons\/[\w-]+|iconoir-react|@carbon\/icons-react|@primer\/octicons-react|@iconify\/[\w-]+|@expo\/vector-icons|@fluentui\/react-icons)(?:\/[^"']*)?["']/g;

export function createReach() {
  let drawings = 0;
  const packages = new Map<string, number>();
  return {
    read({ relPath, text }: CodeFile): void {
      if (!HOLDS_MARKUP.test(relPath)) return;
      if (DRAWING.test(text)) drawings++;
      const names = [...text.matchAll(PACKAGE)].map(([, name]) => name);
      for (const name of new Set(names)) {
        if (name) packages.set(name, (packages.get(name) ?? 0) + 1);
      }
    },
    total(): Reach {
      const most = [...packages].sort(([a, x], [b, y]) => y - x || (a < b ? -1 : 1));
      return { drawings, packages: most.map(([name, files]) => ({ name, files })) };
    },
  };
}
