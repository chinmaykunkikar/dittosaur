export const token = (name: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim();
