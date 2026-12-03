import {
  cellsOf,
  hasMilestone,
  isOpen,
  type LedgerFile,
  readIssues,
  sameCauseProblems,
} from "./records-counts.ts";

type Input = {
  body: string;
  head: string;
  pr: number;
  changed: string[];
  ledger: LedgerFile[];
  baseLedger: LedgerFile[];
  lessons: LedgerFile[];
};

type BodyLine = { number: number; text: string };
type TableRow = { number: number; cells: string[] };
type BodyTable = { header: TableRow; rows: TableRow[] };
type Body = { lines: BodyLine[]; tables: BodyTable[] };

const FIXES_HEADING = "## Defect and review fixes";
const MILESTONE_HEADER = ["Row", "Finding"];
const NO_MILESTONE_HEADER = ["Commit", "Finding", "Same cause as an earlier fix?"];
const SHA = /[0-9a-fA-F]{7,40}/.source;
const COMMIT = new RegExp("^\x60" + SHA + "\x60$");
const GATE = new RegExp("^Gates at \x60(" + SHA + ")\x60");

export function checkPrBody(input: Input): string[] {
  const lines = bodyLines(input.body);
  const body = { lines, tables: bodyTables(lines) };
  return [
    ...fixesProblems(body, input),
    ...gateProblems(body, input.head),
    ...homesProblems(lines, input),
  ];
}

function bodyLines(body: string): BodyLine[] {
  let fence: string | undefined;
  return body.split(/\r?\n/).map((text, index) => {
    const [, marker, tail] = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(text) ?? [];
    const number = index + 1;
    if (fence !== undefined) {
      if (marker?.startsWith(fence) && tail?.trim() === "") fence = undefined;
      return { number, text: "" };
    }
    if (marker !== undefined && (!marker.startsWith("`") || !tail?.includes("`"))) {
      fence = marker;
      return { number, text: "" };
    }
    return { number, text };
  });
}

function headerIs({ cells, expected }: { cells: string[]; expected: string[] }): boolean {
  return cells.length === expected.length && cells.every((cell, i) => cell === expected[i]);
}

function bodyTables(lines: BodyLine[]): BodyTable[] {
  const possibleRows = lines.map(({ number, text }) => {
    const row = /^ {0,3}(\S.*)$/.exec(text)?.[1];
    if (row === undefined || !/(?<!\\)\|/.test(row)) return undefined;
    return { number, cells: cellsOf(row) };
  });
  const tables: BodyTable[] = [];
  for (let i = 0; i < possibleRows.length; i++) {
    const header = possibleRows[i];
    const separator = possibleRows[i + 1];
    if (header === undefined || separator === undefined) continue;
    if (header.cells.length !== separator.cells.length) continue;
    if (!separator.cells.every((cell) => /^:?-+:?$/.test(cell))) continue;
    const rows: TableRow[] = [];
    i += 1;
    for (let row = possibleRows[i + 1]; row !== undefined; row = possibleRows[i + 1]) {
      if (lines[i + 1]?.text.startsWith("## ")) break;
      rows.push(row);
      i += 1;
    }
    tables.push({ header, rows });
  }
  return tables;
}

function fixesProblems({ lines, tables }: Body, input: Input): string[] {
  const start = lines.find(({ text }) => text.startsWith(FIXES_HEADING));
  if (start === undefined) return [];
  const end = lines.slice(start.number).find(({ text }) => text.startsWith("## "))?.number;
  const milestone = hasMilestone(input.ledger, input.pr);
  const ids = new Set(readIssues(input.ledger).map((issue) => issue.id));
  const searched = [...input.ledger, ...input.lessons];
  const problems: string[] = [];
  for (const { header, rows } of tables) {
    if (header.number <= start.number || (end !== undefined && header.number >= end)) continue;
    const headers = header.cells;
    const milestoneForm = headerIs({ cells: headers, expected: MILESTONE_HEADER });
    const noMilestoneForm = headerIs({ cells: headers, expected: NO_MILESTONE_HEADER });
    if (!milestoneForm && !noMilestoneForm) {
      problems.push(`line ${header.number}: unknown Defect and review fixes table header.`);
      continue;
    }
    if (rows.every(({ cells }) => cells.every((cell) => cell === ""))) continue;
    if (milestone !== milestoneForm) {
      const form = milestone ? "Row and Finding" : "Commit, Finding and Same cause";
      problems.push(`line ${header.number}: expected the ${form} table for this PR.`);
      continue;
    }
    for (const { number, cells } of rows) {
      const [first = "", , answer = ""] = cells;
      if (cells.length !== headers.length) {
        problems.push(`line ${number}: expected ${headers.length} cells in the fixes table.`);
      } else if (milestoneForm) {
        problems.push(...milestoneRowProblems({ cell: first, line: number, ids }));
      } else if (!answer.startsWith("Not fixed here")) {
        if (first !== "description" && !first.split(",").every((id) => COMMIT.test(id.trim())))
          problems.push(
            `line ${number}: Commit must be description or comma-separated commit IDs in backticks.`,
          );
        problems.push(
          ...sameCauseProblems({
            row: { kind: "pr-body", line: number, cell: answer },
            searched,
            ids,
          }),
        );
      }
    }
  }
  return problems;
}

function milestoneRowProblems({
  cell,
  line,
  ids,
}: {
  cell: string;
  line: number;
  ids: ReadonlySet<number>;
}): string[] {
  const named = [...cell.matchAll(/\bDQ-(\d+)\b/g)];
  if (named.length === 0) return [`line ${line}: the Row cell must name a ledger ID.`];
  return named
    .filter(([, id]) => !ids.has(Number(id)))
    .map(([id]) => `line ${line}: ${id} is not a row of the ledger files.`);
}

function gateProblems({ lines, tables }: Body, head: string): string[] {
  const cellsAt = new Map<number, string[]>();
  for (const { header, rows } of tables)
    for (const { number, cells } of [header, ...rows]) cellsAt.set(number, cells);
  const problems: string[] = [];
  let first: number | undefined;
  for (const { number, text } of lines) {
    const fields = cellsAt.get(number) ?? [text];
    for (const field of fields) {
      const sha = GATE.exec(field)?.[1];
      if (sha === undefined) continue;
      if (first !== undefined)
        problems.push(`line ${number}: a second gate line follows line ${first}.`);
      else first = number;
      if (!head.toLowerCase().startsWith(sha.toLowerCase()))
        problems.push(`line ${number}: gate commit ${sha} is not a prefix of the PR head.`);
    }
  }
  return problems;
}

function homesProblems(lines: BodyLine[], input: Input): string[] {
  const [first, ...extra] = lines.filter(({ text }) => text.startsWith("Homes:"));
  const problems = extra.map(
    ({ number }) => `line ${number}: a second Homes line follows line ${first?.number}.`,
  );
  const named = new Set(
    [...(first?.text ?? "").matchAll(/\bDQ-(\d+)\b/g)].map(([, id]) => Number(id)),
  );
  const changed = new Set(input.changed);
  const due = new Map<number, string>();
  for (const files of [input.baseLedger, input.ledger]) {
    const issues = readIssues(files);
    const fixes = new Map(issues.map(({ id, fix }) => [id, fix]));
    for (const issue of issues.filter(isOpen)) {
      const path = matchingHomePath({ id: issue.id, fixes, changed });
      if (path !== undefined) due.set(issue.id, path);
    }
  }
  for (const [id, path] of [...due].sort(([a], [b]) => a - b)) {
    if (named.has(id)) continue;
    const where = first === undefined ? "" : `line ${first.number}: `;
    problems.push(`${where}Homes: missing DQ-${String(id).padStart(3, "0")} for \`${path}\`.`);
  }
  return problems;
}

function matchingHomePath({
  id,
  fixes,
  changed,
}: {
  id: number;
  fixes: ReadonlyMap<number, string>;
  changed: ReadonlySet<string>;
}): string | undefined {
  const seen = new Set<number>();
  const pending = [id];
  for (const candidate of pending) {
    if (seen.has(candidate)) continue;
    seen.add(candidate);
    const fix = fixes.get(candidate) ?? "";
    for (const [, path] of fix.matchAll(/\bnext PR that changes `([^`]+)`/g)) {
      if (path !== undefined && changed.has(path)) return path;
    }
    for (const [, reference] of fix.matchAll(/\bHome: as DQ-(\d+)\b/g)) {
      if (reference !== undefined) pending.push(Number(reference));
    }
  }
  return undefined;
}
