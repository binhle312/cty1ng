// The counts behind `pnpm records:counts`: the rows of the ledger files are the one home of each
// issue and round, and this module writes the counts that other tables give from them
// (plans/p3-records-counts.md). It owns two kinds of cells:
// - the rows of the milestone view whose "Lesson source coverage" cell ends with OWNED_MARKER;
// - the four count cells of each register row with the coverage `Ledger`.
// Pure: the caller reads and writes the files. Tables are found by their header line, in any file,
// so a move of rows to another file changes nothing here.

export type LedgerFile = { path: string; text: string };
export const LEDGER_FILES = [
  "docs/delivery-quality.md",
  "docs/delivery-quality-archive.md",
] as const;
export const LESSONS_DIR = "docs/lessons-learned";

export function isLessonPath(path: string): boolean {
  return (
    path.startsWith(LESSONS_DIR + "/") && /^[^/]+\.md$/.test(path.slice(LESSONS_DIR.length + 1))
  );
}

export const OWNED_MARKER = "written by `pnpm records:counts`";

const PULL_LINK = "https://github.com/binhle312/cty1ng/pull";
const ISSUE_ROW = /^\| DQ-(\d+) \|/;
const ISSUE_STATE_COLUMN = 6;
const ISSUE_FIX_COLUMN = 8;
const STATES = ["open", "partial", "fixed", "dropped", "withdrawn", "unknown"] as const;
type State = (typeof STATES)[number];

const TABLES = {
  milestones: { name: "the milestone view", header: "| Milestone | PRs in baseline population |" },
  register: { name: "the PR register", header: "| PR | Milestone / slice |" },
} as const;
const ROUND_HEADER = "| PR / round ID |";
const WRITE_HINT = "Run `pnpm records:counts --write`.";

type Issue = {
  id: number;
  path: string;
  milestone: string;
  discoveryPr: number | undefined;
  // The discovery cell names a PR (`#N`), in the form `/ #N /` or not.
  foundNamesPr: boolean;
  state: State | undefined;
  fix: string;
  escaped: "yes" | "no" | "unrecorded";
};

// A table row: where it is, and its cells as they are written.
type Row = { path: string; line: number; cells: string[] };
type Table = { path: string; headers: string[]; rows: Row[] };

type Ledger = {
  issues: Issue[];
  rounds: Map<number, number>;
  milestones: Table;
  register: Table;
};

// The cells of a Markdown table line, split at each `|` that is not escaped.
export function cellsOf(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/(?<!\\)\|$/, "")
    .split(/(?<!\\)\|/)
    .map((cell) => cell.trim());
}

function lineOf(cells: readonly string[]): string {
  return `| ${cells.join(" | ")} |`;
}

function dq(id: number): string {
  return `DQ-${String(id).padStart(3, "0")}`;
}

// "DQ-001 to DQ-003, DQ-007, DQ-008": a run of three or more ids is a range.
export function formatIds(ids: readonly number[]): string {
  const sorted = [...new Set(ids)].sort((a, b) => a - b);
  const parts: string[] = [];
  let start = 0;
  while (start < sorted.length) {
    let end = start;
    while (end + 1 < sorted.length && sorted[end + 1] === (sorted[end] ?? 0) + 1) end++;
    const run = sorted.slice(start, end + 1);
    if (run.length >= 3) parts.push(`${dq(run[0] ?? 0)} to ${dq(run[run.length - 1] ?? 0)}`);
    else parts.push(...run.map(dq));
    start = end + 1;
  }
  return parts.join(", ");
}

function tablesWithHeader(input: { files: readonly LedgerFile[]; header: string }): Table[] {
  const tables: Table[] = [];
  for (const file of input.files) {
    const lines = file.text.split("\n");
    lines.forEach((line, index) => {
      if (!line.startsWith(input.header)) return;
      const rows: Row[] = [];
      for (let next = index + 2; next < lines.length; next++) {
        const row = lines[next] ?? "";
        if (!row.startsWith("|")) break;
        rows.push({ path: file.path, line: next, cells: cellsOf(row) });
      }
      tables.push({ path: file.path, headers: cellsOf(line), rows });
    });
  }
  return tables;
}

function readIssueState(cells: readonly string[]): State | undefined {
  return STATES.find((state) => state === cells[ISSUE_STATE_COLUMN]);
}

function parseIssue(input: { path: string; line: string }): Issue | undefined {
  const match = ISSUE_ROW.exec(input.line);
  if (match === null) return undefined;
  const cells = cellsOf(input.line);
  const last = cells[cells.length - 1] ?? "";
  const recorded = /escaped: /.test(last) && !/escaped: unknown/.test(last);
  return {
    id: Number(match[1]),
    path: input.path,
    milestone: (cells[1] ?? "").split(/[\s/]/)[0] ?? "",
    discoveryPr: numberOf(/\/ #(\d+) \//.exec(cells[2] ?? "")?.[1]),
    foundNamesPr: /#\d/.test(cells[2] ?? ""),
    state: readIssueState(cells),
    fix: cells[ISSUE_FIX_COLUMN] ?? "",
    escaped: /escaped: yes/.test(last) ? "yes" : recorded ? "no" : "unrecorded",
  };
}

function numberOf(text: string | undefined): number | undefined {
  return text === undefined ? undefined : Number(text);
}

// The PR of a round row: `[#N](…) / …` or `#N / …`.
function roundPr(cell: string): number | undefined {
  const name =
    cell
      .replace(/\(https[^)]*\)/, "")
      .replace(/[[\]]/g, "")
      .split("/")[0] ?? "";
  return numberOf(/^#(\d+)$/.exec(name.trim())?.[1]);
}

function registerPr(row: Row): number | undefined {
  return numberOf(/^\[#(\d+)\]/.exec(row.cells[0] ?? "")?.[1]);
}

export function hasMilestone(files: readonly LedgerFile[], pr: number): boolean {
  const rows = tablesWithHeader({
    files: files.filter((file) => file.path === LEDGER_FILES[0]),
    header: TABLES.register.header,
  }).flatMap((table) => table.rows);
  const row = rows.find((candidate) => registerPr(candidate) === pr);
  return row !== undefined && !(row.cells[1] ?? "").startsWith("No milestone");
}

export function readIssues(files: readonly LedgerFile[]): Issue[] {
  return files.flatMap((file) =>
    file.text.split("\n").flatMap((line) => parseIssue({ path: file.path, line }) ?? []),
  );
}

function readLedger(files: readonly LedgerFile[]): { ledger?: Ledger; problems: string[] } {
  const problems: string[] = [];
  const found = Object.values(TABLES).map((table) => {
    const tables = tablesWithHeader({ files, header: table.header });
    if (tables.length === 0)
      problems.push(
        `No file has the table of ${table.name} (its header starts with "${table.header}").`,
      );
    if (tables.length > 1)
      problems.push(
        `Two tables of ${table.name}: ${tables.map((t) => t.path).join(", ")}. Keep one.`,
      );
    return tables[0];
  });
  problems.push(...splitTables(files), ...cellCountProblems(files));
  const [milestones, register] = found;
  if (problems.length > 0 || milestones === undefined || register === undefined)
    return { problems };
  const issues = readIssues(files);
  const rounds = new Map<number, number>();
  for (const table of tablesWithHeader({ files, header: ROUND_HEADER }))
    for (const row of table.rows) {
      const pr = roundPr(row.cells[0] ?? "");
      if (pr !== undefined) rounds.set(pr, (rounds.get(pr) ?? 0) + 1);
    }
  return { ledger: { issues, rounds, milestones, register }, problems };
}

function idCell(issues: readonly Issue[]): string {
  return issues.length === 0 ? "0" : `${issues.length} (${formatIds(issues.map((i) => i.id))})`;
}

function openCell(issues: readonly Issue[]): string {
  const parts = (["open", "partial"] as const)
    .map((state) => ({ state, count: issues.filter((i) => i.state === state).length }))
    .filter((part) => part.count > 0);
  const total = parts.reduce((sum, part) => sum + part.count, 0);
  if (total === 0) return "0";
  return `${total} (${parts.map((part) => `${part.count} \`${part.state}\``).join(", ")})`;
}

export function isOpen(issue: Issue): boolean {
  return issue.state === "open" || issue.state === "partial";
}

// The cells that the rows give, by table row: the index of each owned cell and its text.
type Owned = { row: Row; name: string; headers: string[]; cells: Map<number, string> };

function ownedCells(ledger: Ledger): Owned[] {
  const counted = ledger.issues.filter((issue) => issue.state !== "withdrawn");
  const owned: Owned[] = [];
  for (const row of ledger.milestones.rows) {
    if (!(row.cells[2] ?? "").endsWith(OWNED_MARKER)) continue;
    const name = row.cells[0] ?? "";
    const key = name.split(" ")[0] ?? "";
    const prs = ledger.register.rows
      .filter((r) => (r.cells[1] ?? "").startsWith(name))
      .flatMap((r) => registerPr(r) ?? [])
      .sort((a, b) => a - b);
    const issues = counted.filter((issue) => issue.milestone === key);
    const recorded = issues.filter((issue) => issue.escaped !== "unrecorded").length;
    const escaped = issues.filter((issue) => issue.escaped === "yes").length;
    const rounds = prs.reduce((sum, pr) => sum + (ledger.rounds.get(pr) ?? 0), 0);
    owned.push({
      row,
      name: `"${name}"`,
      headers: ledger.milestones.headers,
      cells: new Map([
        [1, `${prs.map((pr) => `#${pr}`).join(", ")} (the register rows of this milestone)`],
        [3, `${issues.length} itemized`],
        [4, openCell(issues)],
        [
          5,
          `${escaped} in the ${recorded} rows that record it; ${issues.length - recorded} rows do not record it`,
        ],
        [6, `${rounds} logged`],
      ]),
    });
  }
  for (const row of ledger.register.rows) {
    const pr = registerPr(row);
    if (row.cells[2] !== "Ledger" || pr === undefined) continue;
    const issues = counted.filter((issue) => issue.discoveryPr === pr);
    owned.push({
      row,
      name: `#${pr}`,
      headers: ledger.register.headers,
      cells: new Map([
        [3, idCell(issues)],
        [4, idCell(issues.filter(isOpen))],
        [5, idCell(issues.filter((issue) => issue.escaped === "yes"))],
        [6, String(ledger.rounds.get(pr) ?? 0)],
      ]),
    });
  }
  return owned;
}

const ISSUE_HEADER = "| Issue ID |";

// A row with more or fewer cells than its header: a stray or missing `|` moves each later cell,
// so the state, the discovery PR or the escaped value would be read from the wrong cell.
function cellCountProblems(files: readonly LedgerFile[]): string[] {
  const headers = [ISSUE_HEADER, ROUND_HEADER, ...Object.values(TABLES).map((t) => t.header)];
  return headers.flatMap((header) =>
    tablesWithHeader({ files, header }).flatMap((table) =>
      table.rows
        .filter((row) => row.cells.length !== table.headers.length)
        .map(
          (row) =>
            `${row.path}:${row.line + 1}: the row ${row.cells[0] ?? ""} has ${row.cells.length} cells; its header has ${table.headers.length}. Fix the stray or missing "|".`,
        ),
    ),
  );
}

// A table row after a line that is not a table line starts a new table, and with no header row
// after it, Markdown shows its rows as text: a blank line split the table.
function splitTables(files: readonly LedgerFile[]): string[] {
  const problems: string[] = [];
  for (const file of files) {
    const lines = file.text.split("\n");
    lines.forEach((line, index) => {
      const previous = index === 0 ? "" : (lines[index - 1] ?? "");
      if (!line.startsWith("|") || previous.startsWith("|")) return;
      if (/^\|( *:?-+:? *\|)+$/.test(lines[index + 1] ?? "")) return;
      problems.push(
        `${file.path}:${index + 1}: a table row with no header row before it: a blank line or text split the table, and its rows show as text. Join the table.`,
      );
    });
  }
  return problems;
}

function structureProblems(ledger: Ledger): string[] {
  const problems: string[] = [];
  const paths = new Map<number, string[]>();
  for (const issue of ledger.issues)
    paths.set(issue.id, [...(paths.get(issue.id) ?? []), issue.path]);
  for (const [id, where] of paths)
    if (where.length > 1)
      problems.push(
        `${dq(id)} is in ${where.length} rows (${where.join(", ")}): each id has one row.`,
      );
  for (const issue of ledger.issues) {
    if (issue.state === undefined)
      problems.push(
        `${issue.path}: ${dq(issue.id)} has no state cell (open, partial, fixed, dropped, withdrawn or unknown).`,
      );
    if (issue.foundNamesPr && issue.discoveryPr === undefined)
      problems.push(
        `${issue.path}: ${dq(issue.id)} names a PR in its "Found date / discovery PR / round" cell, but not as "/ #N /".`,
      );
  }
  const keys = new Map<string, string[]>();
  for (const row of ledger.milestones.rows) {
    if (!(row.cells[2] ?? "").endsWith(OWNED_MARKER)) continue;
    const name = row.cells[0] ?? "";
    const key = name.split(" ")[0] ?? "";
    keys.set(key, [...(keys.get(key) ?? []), name]);
  }
  for (const [key, names] of keys)
    if (names.length > 1)
      problems.push(
        `Two rows of the milestone view count the ledger milestone "${key}": ${names.map((n) => `"${n}"`).join(", ")}. Give each a first word of its own.`,
      );
  const registered = new Set(ledger.register.rows.flatMap((row) => registerPr(row) ?? []));
  for (const row of ledger.milestones.rows) {
    if (!(row.cells[2] ?? "").endsWith(OWNED_MARKER)) continue;
    const name = row.cells[0] ?? "";
    const key = name.split(" ")[0] ?? "";
    const missing = new Map<number, number[]>();
    for (const issue of ledger.issues)
      if (
        issue.milestone === key &&
        issue.discoveryPr !== undefined &&
        !registered.has(issue.discoveryPr)
      )
        missing.set(issue.discoveryPr, [...(missing.get(issue.discoveryPr) ?? []), issue.id]);
    for (const [pr, ids] of missing)
      problems.push(
        `#${pr} has ${key} rows (${formatIds(ids)}) and no register row in ${ledger.register.path} §3. Add: ${lineOf([`[#${pr}](${PULL_LINK}/${pr})`, `${name} / <slice>`, "Ledger", "0", "0", "0", "0", "—"])}, then run \`pnpm records:counts --write\`.`,
      );
  }
  return problems;
}

function staleProblems(ledger: Ledger): string[] {
  const problems: string[] = [];
  for (const owned of ownedCells(ledger)) {
    for (const [index, want] of owned.cells) {
      const now = owned.row.cells[index] ?? "";
      if (now !== want)
        problems.push(
          `${owned.row.path}: the row ${owned.name}, cell "${owned.headers[index] ?? index}" is "${now}"; the rows give "${want}". ${WRITE_HINT}`,
        );
    }
  }
  return problems;
}

// The "Same cause?" answer of a row lives in its "Fix and verification" cell (AGENTS.md §9; owner,
// 2026-11-18, q4 Q3 A). Two checks, by id; a withdrawn row has no fix to answer for:
// - DQ-751 to DQ-777 (the rows of #135): the form below, with any search text.
// - From DQ-853 on (owner, 2026-11-19, morning Q4 A, "new rows only"): the search is one pattern
//   that this module runs again, each id that the row cites must be in a hit line other than the
//   row, and a yes names its §9 step. The rows in between belong to PRs that were open then.
const OLD_FORM = { first: 751, last: 777 };
const FIRST_SEARCHED_ID = 853;
// `Same cause: yes|no (search: <command or places>: <hits>)`; an escaped `\|` may be in the search.
const OLD_ANSWER = /Same cause: (yes|no) \(search: (?:[^|\\]|\\.)+?: (?:[^|\\]|\\.)+\)/;
// `Same cause: no (search: `<pattern>`: <hits>)`, or `yes (… <hits>; §9: <step>)`. The hits have
// no `;` or `)`.
const ANSWER_MARKER = "Same cause:";
const ANSWER_PATTERN = /^ (yes|no) \(search: `([^`]*)`/;
const HITS_START = ": ";
const HITS = /^([^;)]*)([;)]|$)/;
const STEP_START = " §9: ";
const STEPS = [
  /^owner, (?<date>\d{4}-\d{2}-\d{2}), [^,;()\s][^,;()\r\n]* Q\d+[a-z]? [A-Z]\)/,
  /^proposal DQ-(?<proposal>\d+)\)/,
  /^fixed answer \(AGENTS\.md §9, owner 2026-11-11\)\)/,
];
const STEP_HINT =
  '"; §9: owner, <YYYY-MM-DD>, <page> Q<n> <option>", "; §9: proposal DQ-<n>" or "; §9: fixed answer (AGENTS.md §9, owner 2026-11-11)"';

// Why grep -E and a JavaScript regular expression could read a pattern in two ways, or none.
export function patternProblem(pattern: string): string | undefined {
  if (pattern.trim() === "") return "it is empty";
  if (/\\[A-Za-z0-9]/.test(pattern)) return "it has a backslash before a letter or a digit";
  for (const token of ["[[", "(?", "+?", "*?", "??", "{,", "[:", "[^]"]) {
    if (pattern.includes(token)) return `it has "${token}"`;
  }
  try {
    new RegExp(pattern, "i");
  } catch {
    return "it does not compile";
  }
  return undefined;
}

export type Hit = { path: string; line: number; text: string };

// The lines that `grep -n -i -E '<pattern>' <files>` prints, for a pattern with no patternProblem.
export function searchLines(pattern: string, files: readonly LedgerFile[]): Hit[] {
  const regex = new RegExp(pattern, "i");
  return files.flatMap((file) => {
    // grep reads a last line with no newline, and no line after a final newline.
    const lines = file.text.endsWith("\n")
      ? file.text.slice(0, -1).split("\n")
      : file.text.split("\n");
    return lines.flatMap((text, index) =>
      regex.test(text) ? [{ path: file.path, line: index + 1, text }] : [],
    );
  });
}

type SearchedRow = {
  row:
    | { kind: "ledger"; path: string; line: number; cell: string; id: number }
    | { kind: "pr-body"; line: number; cell: string };
  // The files that the pattern reads, and the ids of the ledger rows.
  searched: readonly LedgerFile[];
  ids: ReadonlySet<number>;
};

type Answer = { written: string; cited: string; yes: boolean; step: RegExpExecArray | undefined };

function isCalendarDate(date: string): boolean {
  const instant = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(instant.getTime()) && instant.toISOString().startsWith(`${date}T`);
}

function searchProblems(input: SearchedRow & { where: string }, answer: Answer): string[] {
  const { row, searched, ids } = input;
  const { written, cited, yes, step } = answer;
  const { where } = input;
  const pattern = written.replaceAll("\\|", "|");
  const why = patternProblem(pattern);
  if (why !== undefined)
    return [
      `${where}: the search pattern \`${written}\` is not allowed: ${why} (pull-request.md).`,
    ];
  const hits = searchLines(pattern, searched).filter(
    (hit) => row.kind !== "ledger" || hit.path !== row.path || hit.line !== row.line,
  );
  const scope = row.kind === "ledger" ? "in no line other than this row" : "in no line";
  const problems = (cited.match(/DQ-\d+/g) ?? [])
    .filter((id) => !hits.some((hit) => new RegExp(`${id}(?!\\d)`).test(hit.text)))
    .map(
      (id) =>
        `${where}: the search \`${written}\` finds ${id} ${scope}; cite only ids of its hits (owner, 2026-11-19, morning Q4 A).`,
    );
  if (!yes) return problems;
  if (step === undefined)
    return [...problems, `${where} answers yes and names no §9 step: add ${STEP_HINT}.`];
  const date = step.groups?.date;
  if (date !== undefined && !isCalendarDate(date)) {
    const location =
      row.kind === "ledger" ? `${row.path}: the §9 step of ${dq(row.id)}` : `${where}: the §9 step`;
    return [...problems, `${location} has the date ${date}, which is not a calendar date.`];
  }
  const proposal = numberOf(step.groups?.proposal);
  if (row.kind === "ledger" && proposal === row.id && !row.cell.startsWith("Proposal:"))
    problems.push(
      `${where}: the §9 proposal ${dq(proposal)} is this row; name the row of the proposal.`,
    );
  else if (proposal !== undefined && !ids.has(proposal))
    problems.push(`${where}: the §9 proposal ${dq(proposal)} is not a row of the ledger files.`);
  return problems;
}

export function sameCauseProblems(input: SearchedRow): string[] {
  const { row } = input;
  const { cell } = row;
  const where = row.kind === "ledger" ? `${row.path}: ${dq(row.id)}` : `line ${row.line}`;
  const form = '"Same cause: yes|no (search: `<pattern>`: <hits>)"';
  const formProblem =
    row.kind === "ledger"
      ? `${where} has no ${form} in its "Fix and verification" cell (AGENTS.md §9; each row from ${dq(FIRST_SEARCHED_ID)} on).`
      : `${where}: expected ${form} in the third cell.`;
  const parenthesesProblem = `${where}: the hits hold "("; write the ids with no parentheses`;
  let marker = cell.indexOf(ANSWER_MARKER);
  if (marker === -1) return [formProblem];

  const problems: string[] = [];
  while (marker !== -1) {
    const afterMarker = marker + ANSWER_MARKER.length;
    const header = ANSWER_PATTERN.exec(cell.slice(afterMarker));
    const afterPattern = afterMarker + (header?.[0].length ?? 0);
    marker = cell.indexOf(ANSWER_MARKER, afterPattern);
    const text = cell.slice(afterPattern, marker === -1 ? cell.length : marker);
    if (header === null || !text.startsWith(HITS_START)) {
      problems.push(formProblem);
      continue;
    }
    const hits = HITS.exec(text.slice(HITS_START.length));
    const [, cited = "", end = ""] = hits ?? [];
    if (cited.includes("(")) {
      problems.push(parenthesesProblem);
      continue;
    }
    const [, word, written = ""] = header;
    const rest = HITS_START.length + (hits?.[0].length ?? 0);
    const yes = word === "yes";
    const hasStep = end === ";" && text.startsWith(STEP_START, rest);
    if (end === "" || cited.trim() === "" || (end === ";" && (!yes || !hasStep))) {
      problems.push(formProblem);
      continue;
    }
    const step = hasStep
      ? STEPS.map((form) => form.exec(text.slice(rest + STEP_START.length))).find(
          (match) => match !== null,
        )
      : undefined;
    problems.push(...searchProblems({ ...input, where }, { written, cited, yes, step }));
  }
  return problems;
}

function answerProblems(files: readonly LedgerFile[], lessons: readonly LedgerFile[]): string[] {
  const searched = [...files, ...lessons];
  const ids = new Set(
    files.flatMap((file) =>
      file.text.split("\n").flatMap((line) => numberOf(ISSUE_ROW.exec(line)?.[1]) ?? []),
    ),
  );
  return files.flatMap((file) =>
    file.text.split("\n").flatMap((line, index) => {
      const id = numberOf(ISSUE_ROW.exec(line)?.[1]);
      if (id === undefined) return [];
      const cells = cellsOf(line);
      if (readIssueState(cells) === "withdrawn") return [];
      const cell = cells[ISSUE_FIX_COLUMN] ?? "";
      if (id >= OLD_FORM.first && id <= OLD_FORM.last && !OLD_ANSWER.test(cell))
        return [
          `${file.path}: ${dq(id)} has no "Same cause: yes|no (search: …)" in its "Fix and verification" cell (AGENTS.md §9; rows ${dq(OLD_FORM.first)} to ${dq(OLD_FORM.last)}).`,
        ];
      if (id < FIRST_SEARCHED_ID) return [];
      return sameCauseProblems({
        row: { kind: "ledger", path: file.path, line: index + 1, cell, id },
        searched,
        ids,
      });
    }),
  );
}

// Every problem: the structure of the files, then each owned cell that differs from the rows.
// `lessons` are the other files that a search of a row reads (`docs/lessons-learned/*.md`).
export function checkCounts(
  files: readonly LedgerFile[],
  lessons: readonly LedgerFile[] = [],
): string[] {
  const { ledger, problems } = readLedger(files);
  if (ledger === undefined) return problems;
  // A stale cell counted from broken rows would mislead, and `--write` refuses to write then.
  const structure = structureProblems(ledger);
  if (structure.length > 0) return [...structure, ...answerProblems(files, lessons)];
  return [...answerProblems(files, lessons), ...staleProblems(ledger)];
}

// The files with each owned cell written from the rows. With a structure problem, no file changes.
export function writeCounts(files: readonly LedgerFile[]): {
  files: LedgerFile[];
  problems: string[];
} {
  const { ledger, problems } = readLedger(files);
  if (ledger === undefined) return { files: [...files], problems };
  const structure = structureProblems(ledger);
  if (structure.length > 0) return { files: [...files], problems: structure };
  const lines = new Map(files.map((file) => [file.path, file.text.split("\n")]));
  for (const owned of ownedCells(ledger)) {
    const cells = [...owned.row.cells];
    for (const [index, want] of owned.cells) cells[index] = want;
    const target = lines.get(owned.row.path);
    if (target !== undefined && cells.join("|") !== owned.row.cells.join("|"))
      target[owned.row.line] = lineOf(cells);
  }
  return {
    files: files.map((file) => ({
      path: file.path,
      text: (lines.get(file.path) ?? []).join("\n"),
    })),
    problems: [],
  };
}

// A docs file outside the list that holds ledger rows (a line that starts with `| DQ-<digits> |`).
// An id quoted inside text is not a row.
export function strayLedgerFiles(input: {
  docs: readonly LedgerFile[];
  list: readonly string[];
}): string[] {
  return input.docs
    .filter((file) => !input.list.includes(file.path))
    .flatMap((file) => {
      const ids = file.text
        .split("\n")
        .flatMap((line) => numberOf(ISSUE_ROW.exec(line)?.[1]) ?? []);
      if (ids.length === 0) return [];
      return [
        `${file.path} has ledger rows (${formatIds(ids)}) and is not in LEDGER_FILES of scripts/records-counts.ts: add it there.`,
      ];
    });
}
