import { formatIds, readIssues, type LedgerFile } from "./records-counts.ts";

export const WORD_DIFF_OPTIONS = [
  "--no-color",
  "--no-ext-diff",
  "--no-textconv",
  "--word-diff=porcelain",
  "--word-diff-regex=[^[:space:]]+",
];

function ledgerRows(files: readonly LedgerFile[]): Map<number, string> {
  const rows = new Map<number, string>();
  for (const { path, text } of files) {
    for (const line of text.split("\n")) {
      const [row] = readIssues([{ path, text: line }]);
      if (row !== undefined) rows.set(row.id, line);
    }
  }
  return rows;
}

export function changedLedgerRows({
  base,
  head,
}: {
  base: readonly LedgerFile[];
  head: readonly LedgerFile[];
}): { id: string; base: string; head: string }[] {
  const baseRows = ledgerRows(base);
  const headRows = ledgerRows(head);
  return [...baseRows].flatMap(([id, baseRow]) => {
    const headRow = headRows.get(id) ?? "";
    return baseRow === headRow ? [] : [{ id: formatIds([id]), base: baseRow, head: headRow }];
  });
}

export function removedRuns(diff: string): string[] {
  const removed: string[] = [];
  let inHunk = false;
  for (const line of diff.split("\n")) {
    if (line.startsWith("diff --git ")) inHunk = false;
    if (line.startsWith("@@ ")) inHunk = true;
    if (!inHunk || !line.startsWith("-")) continue;
    const run = line.slice(1);
    if (run.trim() !== "") removed.push(run);
  }
  return removed;
}
