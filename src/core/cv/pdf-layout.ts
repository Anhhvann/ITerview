interface PdfTextItem {
  str: string;
  width: number;
  transform: number[];
}

export function readPdfPage(items: PdfTextItem[]): string {
  const positioned = items.filter((item) => item.str.trim()).map((item) => ({
    text: item.str.trim(), x: item.transform[4], y: item.transform[5], width: item.width,
  }));
  const rows: (typeof positioned)[] = [];
  for (const item of positioned.sort((a, b) => b.y - a.y)) {
    const last = rows.at(-1);
    if (last && Math.abs(last[0].y - item.y) <= 2) last.push(item);
    else rows.push([item]);
  }
  for (const row of rows) row.sort((a, b) => a.x - b.x);
  const starts = new Map<number, number>();
  for (const row of rows) {
    for (const [index, item] of row.entries()) {
      if (index === 0) continue;
      const previous = row[index - 1];
      if (item.x - previous.x - previous.width < 24) continue;
      const x = Math.round(item.x / 8) * 8;
      starts.set(x, (starts.get(x) ?? 0) + 1);
    }
  }
  // Require a repeated gutter on multiple baselines before changing reading order.
  const split = [...starts.entries()].sort((a, b) => b[1] - a[1]).find(([, count]) => count >= 3)?.[0];
  if (split === undefined) return rows.map((r) => r.map((i) => i.text).join(" ")).join("\n");
  const result: string[] = [], left: string[] = [], right: string[] = [];
  const flush = () => { result.push(...left.splice(0), ...right.splice(0)); };
  for (const row of rows) {
    if (row.some((item) => item.x < split - 14 && item.x + item.width > split + 16)) {
      flush();
      result.push(row.map((item) => item.text).join(" "));
      continue;
    }
    const before = row.filter((item) => item.x < split - 12).map((item) => item.text).join(" ");
    const after = row.filter((item) => item.x >= split - 12).map((item) => item.text).join(" ");
    if (before) left.push(before);
    if (after) right.push(after);
  }
  flush();
  return result.join("\n");
}
