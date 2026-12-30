export const INK = "#18181b";

const PAINT = /\s(?:fill|stroke)="(?!none")/;
const PAINTED_ELSEWHERE = /<(?:style|image|use|foreignObject)\b|\sstyle="/;
const DRAWN = /<(?:path|circle|ellipse|rect|line|polyline|polygon|text)\b/;
const STROKED = /\sstroke-(?:width|linecap|linejoin)="/;
const HIDDEN_ROOT = /<svg\b[^<>]*\sfill="none"/;
const HIDDEN_GROUP = /<g\b[^<>]*\sfill="none"/;

function withNamespace(svg: string): string {
  if (/<svg[^<>]*\sxmlns=/.test(svg)) return svg;
  return svg.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
}

function isAllInOneGroup(svg: string): boolean {
  const outside = svg.slice(0, svg.indexOf("<g")) + svg.slice(svg.lastIndexOf("</g>"));
  return svg.split(/<g\b/).length === 2 && !DRAWN.test(outside);
}

function hasNoPaint(svg: string): boolean {
  if (PAINT.test(svg) || PAINTED_ELSEWHERE.test(svg) || !DRAWN.test(svg)) return false;
  return HIDDEN_ROOT.test(svg) || (HIDDEN_GROUP.test(svg) && isAllInOneGroup(svg));
}

function withPaint(svg: string): string {
  if (!hasNoPaint(svg)) return svg;
  const paint = STROKED.test(svg) ? "stroke" : "fill";
  return svg.replace(/<svg\b[^<>]*>/, (root) =>
    root.replace(` ${paint}="none"`, "").replace("<svg", `<svg ${paint}="${INK}"`),
  );
}

export const drawable = (svg: string) => withPaint(withNamespace(svg));
