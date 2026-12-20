interface PdfTextItem {
  str: string;
  width: number;
  transform: number[];
}

type Positioned = { text: string; x: number; y: number; width: number; size: number };

/**
 * Join the pieces of one baseline. Some PDFs place every glyph as its own item, so a space is only
 * inserted where the page shows a real gap (about a fifth of the font size), never between letters.
 */
function joinRow(row: Positioned[]): string {
  let out = "";
  for (const [index, item] of row.entries()) {
    if (index > 0) {
      const prev = row[index - 1];
      const gap = item.x - (prev.x + prev.width);
      const threshold = Math.max(0.8, Math.min(prev.size, item.size) * 0.18);
      if (gap > threshold && !out.endsWith(" ")) out += " ";
    }
    out += item.text;
  }
  return out.replace(/\s+/g, " ").trim();
}

/** Merge glyphs/words that sit close together into one segment, so column checks see phrases, not letters. */
function segmentRow(row: Positioned[]): Positioned[] {
  const segments: Positioned[][] = [];
  for (const item of row) {
    const group = segments.at(-1);
    const prev = group?.at(-1);
    if (group && prev && item.x - (prev.x + prev.width) <= Math.max(3, Math.min(prev.size, item.size) * 1.2)) group.push(item);
    else segments.push([item]);
  }
  return segments.map((group) => {
    const first = group[0], last = group[group.length - 1];
    return { text: joinRow(group), x: first.x, y: first.y, width: last.x + last.width - first.x, size: first.size };
  });
}

export function readPdfPage(items: PdfTextItem[]): string {
  const positioned: Positioned[] = items.filter((item) => item.str.trim()).map((item) => ({
    // Keep a glyph's own leading/trailing space as a gap hint.
    text: item.str.replace(/\s+/g, " "), x: item.transform[4], y: item.transform[5], width: item.width,
    size: Math.abs(item.transform[3]) || Math.abs(item.transform[0]) || 10,
  }));
  const rows: (typeof positioned)[] = [];
  for (const item of positioned.sort((a, b) => b.y - a.y)) {
    const last = rows.at(-1);
    if (last && Math.abs(last[0].y - item.y) <= 2) last.push(item);
    else rows.push([item]);
  }
  for (const row of rows) row.sort((a, b) => a.x - b.x);
  for (const [i, row] of rows.entries()) rows[i] = segmentRow(row);
  const starts = new Map<number, Positioned[]>();
  for (const row of rows) {
    for (const [index, item] of row.entries()) {
      if (index === 0) continue;
      const previous = row[index - 1];
      if (item.x - previous.x - previous.width < 24) continue;
      const x = Math.round(item.x / 8) * 8;
      starts.set(x, [...(starts.get(x) ?? []), item]);
    }
  }
  const DATE_LIKE = /^(?:(?:[A-Za-z]{3,9}\.?|T(?:háng)?\s?\d{1,2}|\d{1,2})[\s/.-]*)?(?:19|20)\d{2}(?:\s*[-–—~]\s*(?:(?:[A-Za-z]{3,9}\.?|\d{1,2})[\s/.-]*)?(?:(?:19|20)\d{2}|present|now|current|nay|hiện tại))?$/i;
  const dateColumn = (group: Positioned[]) =>
    group.filter((item) => DATE_LIKE.test(item.text.trim())).length >= group.length * 0.6;
  const spread = (values: number[]) => Math.max(...values) - Math.min(...values);
  // Require a repeated gutter on multiple baselines before changing reading order.
  // A real second column shares its left edge; right-aligned dates/locations share
  // their right edge instead, and must stay on the same line as their heading.
  const split = [...starts.entries()].sort((a, b) => b[1].length - a[1].length)
    .find(([, group]) => group.length >= 3 && !dateColumn(group) &&
      spread(group.map((item) => item.x)) < spread(group.map((item) => item.x + item.width)))?.[0];
  if (split === undefined) return rows.map(joinRow).join("\n");
  const result: string[] = [], left: string[] = [], right: string[] = [];
  const flush = () => { result.push(...left.splice(0), ...right.splice(0)); };
  for (const row of rows) {
    if (row.some((item) => item.x < split - 14 && item.x + item.width > split + 16)) {
      flush();
      result.push(joinRow(row));
      continue;
    }
    const before = joinRow(row.filter((item) => item.x < split - 12));
    const after = joinRow(row.filter((item) => item.x >= split - 12));
    if (before) left.push(before);
    if (after) right.push(after);
  }
  flush();
  return result.join("\n");
}
