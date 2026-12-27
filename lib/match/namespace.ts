export function withNamespace(svg: string): string {
  if (/<svg[^>]*\sxmlns=/.test(svg)) return svg;
  return svg.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
}
