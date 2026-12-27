const SHORTEST = 4;
const LONG = 8;

function editsBetween(a: string, b: string, most: number): number {
  if (Math.abs(a.length - b.length) > most) return most + 1;
  let older: number[] = [];
  let old = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1];
      const swapped = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1];
      const edits = Math.min(
        (old[j] ?? 0) + 1,
        (row[j - 1] ?? 0) + 1,
        (old[j - 1] ?? 0) + (same ? 0 : 1),
        swapped ? (older[j - 2] ?? 0) + 1 : most + 1,
      );
      row.push(edits);
    }
    if (Math.min(...row) > most) return most + 1;
    older = old;
    old = row;
  }
  return old[b.length] ?? most + 1;
}

export function closestWord(word: string, known: Iterable<string>): string | null {
  if (word.length < SHORTEST) return null;
  const most = word.length >= LONG ? 2 : 1;
  let best: { word: string; edits: number } | null = null;
  for (const other of known) {
    if (other.length < SHORTEST - 1) continue;
    const edits = editsBetween(word, other, most);
    if (edits > most || edits >= (best?.edits ?? Number.POSITIVE_INFINITY)) continue;
    best = { word: other, edits };
  }
  return best?.word ?? null;
}
