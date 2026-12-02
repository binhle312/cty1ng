import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { checkPrBody } from "./lib/pr-body.ts";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const COMMAND = join(ROOT, "scripts/check-pr-body.ts");
const WORKFLOW = join(ROOT, ".github/workflows/pr-body.yml");
const LEDGER = "docs/delivery-quality.md";
const ARCHIVE = "docs/delivery-quality-archive.md";
const HOME_PATH = "scripts/lib/records-counts.ts";
const SHA = "abce618".padEnd(40, "0");
const HEADING = "## Defect and review fixes";
const HEADER = "Commit | Finding | Same cause as an earlier fix?";
const MILESTONE_HEADER = "Row | Finding";
const ANY_ANSWER = "Same cause: no (search: `records`: none)";
const HOME = "Home: the next PR that changes `" + HOME_PATH + "`.";
const HOME_PLACEHOLDER =
  "Homes: <the ids of the ledger rows, open or partial at the base or at the head, whose home is a file of this PR, with commas between them>";
const GATE_PLACEHOLDER =
  "Gates at `<sha>`: <only the local runs that CI does not make, each with its result; else delete this line>";
const COMMIT_PROBLEM =
  "line 4: Commit must be description or comma-separated commit IDs in backticks.";
const FORM_PROBLEM =
  'line 4: expected "Same cause: yes|no (search: `<pattern>`: <hits>)" in the third cell.';
const missingHome = (
  id: string,
  { line, path = HOME_PATH }: { line?: number; path?: string } = {},
) => (line === undefined ? "" : `line ${line}: `) + `Homes: missing ${id} for \`${path}\`.`;

function table(header: string, ...rows: string[]): string {
  const rule = header
    .split(" | ")
    .map(() => "---")
    .join(" | ");
  return [HEADING, `| ${header} |`, `| ${rule} |`, ...rows.map((row) => `| ${row} |`)].join("\n");
}

function answerTable({
  answer,
  commit = "`abce618`",
}: {
  answer: string;
  commit?: string;
}): string {
  return table(HEADER, `${commit} | Finding text | ${answer}`);
}

function issue(
  id: number,
  {
    finding = "Finding",
    state = "fixed",
    fix = "",
  }: {
    finding?: string;
    state?: string;
    fix?: string;
  } = {},
): string {
  return `| DQ-${id} | Audit | Source | Defect | ${finding} | — | ${state} | Evidence | ${fix} | Related |`;
}

function register(pr: number, milestone: string): string {
  return [
    "| PR | Milestone / slice | Coverage |",
    "| --- | --- | --- |",
    `| [#${pr}](https://github.com/binhle312/cty1ng/pull/${pr}) | ${milestone} | Ledger |`,
  ].join("\n");
}

function bodyCheck(
  body: string,
  options: Partial<Parameters<typeof checkPrBody>[0]> = {},
): string[] {
  return checkPrBody({
    body,
    head: SHA,
    pr: 163,
    changed: [],
    ledger: [],
    baseLedger: [],
    lessons: [],
    ...options,
  });
}

function ledger(...lines: string[]) {
  return [{ path: LEDGER, text: lines.join("\n\n") }];
}

it("accepts a valid no-milestone table", () => {
  expect(bodyCheck(answerTable({ answer: ANY_ANSWER })), "valid no-milestone table").toEqual([]);
});

it.each([
  ["no milestone, no-milestone form", { header: HEADER, row: " |  | ", files: [] }],
  ["no milestone, milestone form", { header: MILESTONE_HEADER, row: " | ", files: [] }],
  [
    "milestone, no-milestone form",
    { header: HEADER, row: " |  | ", files: ledger(register(163, "Audit")) },
  ],
  [
    "milestone, milestone form",
    { header: MILESTONE_HEADER, row: " | ", files: ledger(register(163, "Audit")) },
  ],
])("accepts an empty template table for %s", (label, { header, row, files }) => {
  expect(bodyCheck(table(header, row), { ledger: files }), label).toEqual([]);
});

it("accepts description in the Commit cell", () => {
  expect(
    bodyCheck(answerTable({ answer: ANY_ANSWER, commit: "description" })),
    "description commit cell",
  ).toEqual([]);
});

it("accepts two commit IDs in the Commit cell", () => {
  expect(
    bodyCheck(answerTable({ answer: ANY_ANSWER, commit: "`abce618`, `95031d2`" })),
    "two commit IDs",
  ).toEqual([]);
});

it("rejects other text in the Commit cell", () => {
  expect(
    bodyCheck(answerTable({ answer: ANY_ANSWER, commit: "`abce618` (gates)" })),
    "other commit text",
  ).toEqual([COMMIT_PROBLEM]);
});

it("rejects a free-text answer", () => {
  expect(
    bodyCheck(answerTable({ answer: "No, in the lead agent's view" })),
    "free-text third cell",
  ).toEqual([FORM_PROBLEM]);
});

it("rejects a cited ID absent from the search hits", () => {
  const body = answerTable({ answer: "Same cause: no (search: `prior fix`: DQ-854)" });
  expect(bodyCheck(body, { ledger: ledger(issue(854)) }), "ID outside the search hits").toEqual([
    "line 4: the search `prior fix` finds DQ-854 in no line; cite only ids of its hits (owner, 2026-11-19, morning Q4 A).",
  ]);
});

it("rejects a left parenthesis in the hits", () => {
  const body = answerTable({ answer: "Same cause: no (search: `prior fix`: DQ-854 (other text))" });
  expect(bodyCheck(body), "left parenthesis in hits").toEqual([
    'line 4: the hits hold "("; write the ids with no parentheses',
  ]);
});

it("checks the cited ID in a second answer", () => {
  const body = answerTable({
    answer: `${ANY_ANSWER} Same cause: no (search: \`prior fix\`: DQ-854)`,
  });
  expect(bodyCheck(body), "second answer has an absent hit").toEqual([
    "line 4: the search `prior fix` finds DQ-854 in no line; cite only ids of its hits (owner, 2026-11-19, morning Q4 A).",
  ]);
});

it("ignores IDs after a stray closing parenthesis in a no answer", () => {
  const body = answerTable({ answer: "Same cause: no (search: `prior fix`: none) DQ-854" });
  expect(bodyCheck(body), "DQ-854 after the end of a no answer").toEqual([]);
});

it("accepts the owner step form in a yes answer", () => {
  const body = answerTable({
    answer: "Same cause: yes (search: `prior fix`: none; §9: owner, 2026-11-19, #135 page Q4 A)",
  });
  expect(bodyCheck(body), "yes with a valid owner step").toEqual([]);
});

it("accepts an arbitrary Commit cell for Not fixed here", () => {
  expect(
    bodyCheck(
      answerTable({
        answer: "Not fixed here (follow-ups row 11)",
        commit: "open (follow-ups row 11)",
      }),
    ),
    "unrestricted Commit cell",
  ).toEqual([]);
});

it("rejects a no-milestone table for a milestone PR", () => {
  expect(
    bodyCheck(answerTable({ answer: ANY_ANSWER }), { ledger: ledger(register(163, "Audit")) }),
    "milestone PR with a no-milestone table",
  ).toEqual(["line 2: expected the Row and Finding table for this PR."]);
});

it("rejects a milestone table for a no-milestone PR", () => {
  const body = table(MILESTONE_HEADER, "DQ-854 | Finding text");
  expect(
    bodyCheck(body, { ledger: ledger(issue(854)) }),
    "no-milestone PR with a milestone table",
  ).toEqual(["line 2: expected the Commit, Finding and Same cause table for this PR."]);
});

it.each([
  [79, "No milestone / principle skill"],
  [98, "No milestone / one home for each settings default"],
])("uses the no-milestone form for register PR #%s", (pr, milestone) => {
  expect(
    bodyCheck(answerTable({ answer: ANY_ANSWER }), { pr, ledger: ledger(register(pr, milestone)) }),
    "No milestone register prefix",
  ).toEqual([]);
});

it("rejects a table with an unknown header", () => {
  expect(
    bodyCheck(table("Finding | Fix", "Finding text | Fix text")),
    "unknown fixes table header",
  ).toEqual(["line 2: unknown Defect and review fixes table header."]);
});

it("accepts a milestone table that cites a ledger row", () => {
  const body = table(MILESTONE_HEADER, "DQ-854 | Finding text");
  expect(
    bodyCheck(body, { ledger: ledger(register(163, "Audit"), issue(854)) }),
    "known milestone ledger row",
  ).toEqual([]);
});

it("rejects a milestone table that cites an unknown ledger row", () => {
  const body = table(MILESTONE_HEADER, "DQ-854 | Finding text");
  expect(
    bodyCheck(body, { ledger: ledger(register(163, "Audit")) }),
    "unknown milestone ledger row",
  ).toEqual(["line 4: DQ-854 is not a row of the ledger files."]);
});

it("accepts a description with no gate line", () => {
  expect(bodyCheck("## What\n\nA fix."), "optional gate line").toEqual([]);
});

it("does not count a home ID in an answer as a named home", () => {
  const body = answerTable({ answer: "Same cause: no (search: `DQ-854`: DQ-854)" });
  const files = ledger(issue(854, { state: "open", fix: HOME }));
  expect(bodyCheck(body, { changed: [HOME_PATH], ledger: files }), "search-only home ID").toEqual([
    missingHome("DQ-854"),
  ]);
});

it("accepts a named home for a changed path", () => {
  const files = ledger(issue(854, { state: "open", fix: HOME }));
  expect(
    bodyCheck("Homes: DQ-854", { changed: [HOME_PATH], ledger: files }),
    "named open home",
  ).toEqual([]);
});

it("rejects two Homes lines", () => {
  expect(bodyCheck("Homes: DQ-854\nHomes: DQ-855"), "duplicate Homes lines").toEqual([
    "line 2: a second Homes line follows line 1.",
  ]);
});

it("does not count a Homes line in a table cell", () => {
  const files = ledger(issue(854, { state: "open", fix: HOME }));
  const body = "| Item | Value |\n| --- | --- |\n| Item | Homes: DQ-854 |";
  expect(
    bodyCheck(body, { changed: [HOME_PATH], ledger: files }),
    "Homes inside a table cell",
  ).toEqual([missingHome("DQ-854")]);
});

it("reads a Homes line directly below a table", () => {
  const files = ledger(issue(854, { state: "open", fix: HOME }));
  const body = "| Item | Value |\n| --- | --- |\n| Item | Value |\nHomes: DQ-854";
  expect(
    bodyCheck(body, { changed: [HOME_PATH], ledger: files }),
    "Homes directly below a table",
  ).toEqual([]);
});

it("accepts the Homes placeholder if no home is due", () => {
  const files = ledger(issue(854, { state: "open", fix: HOME }));
  expect(bodyCheck(HOME_PLACEHOLDER, { ledger: files }), "placeholder with no due home").toEqual(
    [],
  );
});

it("rejects the Homes placeholder if an open home is due", () => {
  const files = ledger(issue(854, { state: "open", fix: HOME }));
  expect(
    bodyCheck(HOME_PLACEHOLDER, { changed: [HOME_PATH], ledger: files }),
    "placeholder with a due home",
  ).toEqual([missingHome("DQ-854", { line: 1 })]);
});

it("requires a home that is partial only at the head", () => {
  const files = ledger(issue(854, { state: "partial", fix: HOME }));
  expect(
    bodyCheck(HOME_PLACEHOLDER, { changed: [HOME_PATH], ledger: files }),
    "head-only partial home",
  ).toEqual([missingHome("DQ-854", { line: 1 })]);
});

it("reads a gate line in a table cell", () => {
  const body = "| Item | Value |\n| --- | --- |\n| Item | Gates at `95031d2`: passed |";
  expect(bodyCheck(body), "table cell gate sha").toEqual([
    "line 3: gate commit 95031d2 is not a prefix of the PR head.",
  ]);
});

it("ignores a gate line with no backticks", () => {
  expect(bodyCheck("Gates at 95031d2"), "gate without backticks").toEqual([]);
});

it("rejects a gate SHA outside the head prefix", () => {
  expect(bodyCheck("Gates at `95031d2`"), "stale gate sha").toEqual([
    "line 1: gate commit 95031d2 is not a prefix of the PR head.",
  ]);
});

it("accepts a seven-character gate prefix", () => {
  expect(bodyCheck("Gates at `abce618`"), "seven-character gate sha").toEqual([]);
});

it("rejects two gate lines", () => {
  const body = "Gates at `abce618`\nGates at `abce618`";
  expect(bodyCheck(body), "duplicate gate lines").toEqual([
    "line 2: a second gate line follows line 1.",
  ]);
});

it("ignores the template gate placeholder", () => {
  expect(bodyCheck(GATE_PLACEHOLDER), "gate placeholder").toEqual([]);
});

it("accepts an incorrect table outside the fixes section", () => {
  const body = table("Unknown | Header", "one | two").replace(HEADING, "## Other");
  expect(bodyCheck(body), "no fixes section").toEqual([]);
});

it("finds the fixes heading with a suffix", () => {
  const body = answerTable({ answer: "free text" }).replace(
    HEADING,
    `${HEADING} (when a review found something)`,
  );
  expect(bodyCheck(body), "fixes heading suffix").toEqual([FORM_PROBLEM]);
});

it("checks a fixes table without outer pipes", () => {
  const body = answerTable({ answer: "free text" }).replace(/^\| (.*) \|$/gm, "$1");
  expect(bodyCheck(body), "fixes table without outer pipes").toEqual([FORM_PROBLEM]);
});

it("reads a gate cell in an indented table", () => {
  const body = "  | Item | Value |\n  | --- | --- |\n  | Item | Gates at `95031d2` |";
  expect(bodyCheck(body), "gate cell inside an indented table").toEqual([
    "line 3: gate commit 95031d2 is not a prefix of the PR head.",
  ]);
});

it("reads CRLF body lines like LF", () => {
  const body = answerTable({ answer: "free text" }) + "\nGates at `abce618`";
  expect(bodyCheck(body.replaceAll("\n", "\r\n")), "CRLF body diagnostics").toEqual([FORM_PROBLEM]);
});

it("reads an escaped pipe as an alternation in a pattern", () => {
  const body = answerTable({ answer: "Same cause: no (search: `other\\|prior fix`: DQ-854)" });
  const lessons = [{ path: "docs/lessons-learned/earlier.md", text: "prior fix: DQ-854" }];
  expect(bodyCheck(body, { lessons }), "escaped pipe pattern").toEqual([]);
});

it("accepts an empty description if there is no home row", () => {
  expect(bodyCheck(""), "empty description").toEqual([]);
});

it("ignores a fixes table inside a code fence", () => {
  expect(
    bodyCheck("~~~markdown\n" + answerTable({ answer: "free text" }) + "\n~~~"),
    "fenced fixes table",
  ).toEqual([]);
});

it("ignores a gate line inside a code fence", () => {
  expect(bodyCheck("```\nGates at `95031d2`\n```"), "fenced gate line").toEqual([]);
});

it("requires an unnamed open home for a changed path", () => {
  const files = ledger(issue(854, { state: "open", fix: HOME }));
  expect(bodyCheck("", { changed: [HOME_PATH], ledger: files }), "unnamed open home").toEqual([
    missingHome("DQ-854"),
  ]);
});

it("requires a home whose second path is changed", () => {
  const files = ledger(
    issue(854, {
      state: "open",
      fix: "Home: the next PR that changes `a.md` or the next PR that changes `b.md`.",
    }),
  );
  expect(bodyCheck("", { changed: ["b.md"], ledger: files }), "second home path").toEqual([
    missingHome("DQ-854", { path: "b.md" }),
  ]);
});

it("requires an open home when the finding says fixed", () => {
  const files = ledger(issue(854, { finding: "fixed", state: "open", fix: HOME }));
  expect(
    bodyCheck("", { changed: [HOME_PATH], ledger: files }),
    "open State with fixed finding",
  ).toEqual([missingHome("DQ-854")]);
});

it("omits a closed home when the finding says open", () => {
  const files = ledger(issue(854, { finding: "open", state: "fixed", fix: HOME }));
  expect(
    bodyCheck("", { changed: [HOME_PATH], ledger: files }),
    "fixed State with open finding",
  ).toEqual([]);
});

it("follows a home reference to the named row", () => {
  const files = ledger(
    issue(854, { state: "open", fix: HOME }),
    issue(855, { state: "open", fix: "Home: as DQ-854." }),
  );
  expect(
    bodyCheck("Homes: DQ-854", { changed: [HOME_PATH], ledger: files }),
    "inherited home",
  ).toEqual([missingHome("DQ-855", { line: 1 })]);
});

it("requires a home that follows a row whose second path is changed", () => {
  const files = ledger(
    issue(854, {
      state: "open",
      fix: "Home: the next PR that changes `a.md` or the next PR that changes `b.md`.",
    }),
    issue(855, { state: "open", fix: "Home: as DQ-854." }),
  );
  expect(
    bodyCheck("Homes: DQ-854", { changed: ["b.md"], ledger: files }),
    "inherited second home path",
  ).toEqual([missingHome("DQ-855", { line: 1, path: "b.md" })]);
});

it("omits a home closed at both revisions", () => {
  const files = ledger(issue(854, { state: "fixed", fix: HOME }));
  expect(
    bodyCheck("", { changed: [HOME_PATH], baseLedger: files, ledger: files }),
    "home already closed at base",
  ).toEqual([]);
});

it("requires a home open at the base that closes at the head", () => {
  const baseLedger = ledger(issue(854, { state: "open", fix: HOME }));
  const files = ledger(issue(854, { state: "fixed", fix: HOME }));
  expect(
    bodyCheck("", { changed: [HOME_PATH], baseLedger, ledger: files }),
    "home open at base",
  ).toEqual([missingHome("DQ-854")]);
});

function withRepo(run: (cwd: string) => void): void {
  const cwd = mkdtempSync(join(tmpdir(), "check-pr-body-"));
  try {
    git({ cwd, args: ["init", "-q"] });
    git({ cwd, args: ["config", "user.name", "PR body test"] });
    git({ cwd, args: ["config", "user.email", "pr-body@example.invalid"] });
    run(cwd);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

function git({ cwd, args }: { cwd: string; args: string[] }): string {
  return execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
}

function commit({ cwd, message }: { cwd: string; message: string }): string {
  git({ cwd, args: ["add", "."] });
  git({ cwd, args: ["commit", "-qm", message] });
  return git({ cwd, args: ["rev-parse", "HEAD"] });
}

function cli(
  args: string[],
  { cwd = ROOT, env = process.env }: { cwd?: string; env?: NodeJS.ProcessEnv } = {},
) {
  const result = spawnSync(process.execPath, [COMMAND, ...args], { cwd, encoding: "utf8", env });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

function flags(bodyPath: string, { base, head = base }: { base: string; head?: string }): string[] {
  return ["--body", bodyPath, "--base", base, "--head", head, "--pr", "163"];
}

it("reads a missing base archive as empty", () => {
  withRepo((cwd) => {
    mkdirSync(join(cwd, "docs"));
    writeFileSync(join(cwd, LEDGER), "");
    const base = commit({ cwd, message: "base without an archive" });
    writeFileSync(join(cwd, ARCHIVE), issue(854));
    const head = commit({ cwd, message: "add archive at head" });
    writeFileSync(join(cwd, "body.md"), "");
    expect(cli(flags("body.md", { base, head }), { cwd }), "missing archive at base").toEqual({
      status: 0,
      stdout: "",
      stderr: "",
    });
  });
});

it("lists the old path of a renamed file", () => {
  withRepo((cwd) => {
    mkdirSync(join(cwd, "docs"));
    writeFileSync(
      join(cwd, LEDGER),
      issue(854, { state: "open", fix: "Home: the next PR that changes `old.txt`." }),
    );
    writeFileSync(join(cwd, "old.txt"), "move this text\n");
    const base = commit({ cwd, message: "add home at old path" });
    git({ cwd, args: ["mv", "old.txt", "new.txt"] });
    const head = commit({ cwd, message: "rename file" });
    writeFileSync(join(cwd, "body.md"), "");
    expect(cli(flags("body.md", { base, head }), { cwd }), "rename counts old path").toEqual({
      status: 1,
      stdout: "",
      stderr: missingHome("DQ-854", { path: "old.txt" }) + "\n",
    });
  });
});

it("searches head lessons for a cited ID", () => {
  withRepo((cwd) => {
    mkdirSync(join(cwd, "docs/lessons-learned"), { recursive: true });
    writeFileSync(join(cwd, LEDGER), "");
    const base = commit({ cwd, message: "base without the lesson" });
    const lesson = "docs/lessons-learned/earlier.md";
    writeFileSync(join(cwd, lesson), "earlier fix: DQ-854");
    const head = commit({ cwd, message: "add the head lesson" });
    writeFileSync(
      join(cwd, "body.md"),
      answerTable({ answer: "Same cause: no (search: `earlier fix`: DQ-854)" }),
    );
    expect(cli(flags("body.md", { base, head }), { cwd }), "lesson present only at head").toEqual({
      status: 0,
      stdout: "",
      stderr: "",
    });
  });
});

function deletedLesson(cwd: string): { base: string; head: string; lesson: string } {
  mkdirSync(join(cwd, "docs/lessons-learned"), { recursive: true });
  const lesson = "docs/lessons-learned/deleted.md";
  writeFileSync(join(cwd, lesson), "deleted lesson: DQ-854\n");
  const base = commit({ cwd, message: "add the base lesson" });
  git({ cwd, args: ["rm", "-q", lesson] });
  const head = commit({ cwd, message: "delete the base lesson" });
  return { base, head, lesson };
}

it("finds a cited ID in a base lesson deleted at the head", () => {
  withRepo((cwd) => {
    const { base, head } = deletedLesson(cwd);
    writeFileSync(
      join(cwd, "body.md"),
      answerTable({ answer: "Same cause: no (search: `deleted lesson`: DQ-854)" }),
    );
    expect(
      cli(flags("body.md", { base, head }), { cwd }),
      "hit in the deleted base lesson",
    ).toEqual({ status: 0, stdout: "", stderr: "" });
  });
});

it("reports a missing flag", () => {
  const result = cli(["--body", "body.md", "--head", SHA, "--pr", "163"]);
  expect(result, "missing --base flag").toEqual({
    status: 1,
    stdout: "",
    stderr: "check:pr-body: missing --base\n",
  });
});

it("reports an unknown flag", () => {
  const result = cli(["--unknown"]);
  expect(result, "unknown --unknown flag").toEqual({
    status: 1,
    stdout: "",
    stderr: "check:pr-body: Unknown option '--unknown'\n",
  });
});

it("reports a flag with no value", () => {
  const result = cli(["--body"]);
  expect(result, "missing value for --body").toEqual({
    status: 1,
    stdout: "",
    stderr: "check:pr-body: Option '--body <value>' argument missing\n",
  });
});

it("reports an invalid PR number", () => {
  const result = cli(["--body", "body.md", "--base", SHA, "--head", SHA, "--pr", "0"]);
  expect(result, "invalid --pr value").toEqual({
    status: 1,
    stdout: "",
    stderr: "check:pr-body: --pr must be a positive whole number\n",
  });
});

it("reports an unreadable body file", () => {
  withRepo((cwd) => {
    const result = cli(flags("missing.md", { base: SHA }), { cwd });
    expect(result, "unreadable body file").toEqual({
      status: 1,
      stdout: "",
      stderr: "check:pr-body: cannot read body file missing.md\n",
    });
  });
});

it.each(["short SHA", "HEAD"])("accepts a full gate SHA with --head %s", (revision) => {
  withRepo((cwd) => {
    git({ cwd, args: ["commit", "--allow-empty", "-qm", "initial commit"] });
    const sha = git({ cwd, args: ["rev-parse", "HEAD"] });
    const short = sha.slice(0, 8);
    const head = revision === "HEAD" ? revision : short;
    writeFileSync(join(cwd, "body.md"), `Gates at \`${sha}\`\n`);
    const result = cli(flags("body.md", { base: short, head }), { cwd });
    expect(result, `full gate SHA with --head ${revision}`).toEqual({
      status: 0,
      stdout: "",
      stderr: "",
    });
  });
});

it.each(["base", "head"])("reports an unknown --%s revision", (flag) => {
  withRepo((cwd) => {
    git({ cwd, args: ["commit", "--allow-empty", "-qm", "initial commit"] });
    const sha = git({ cwd, args: ["rev-parse", "HEAD"] });
    writeFileSync(join(cwd, "body.md"), "");
    const args = flags("body.md", {
      base: flag === "base" ? "unknown-revision" : sha,
      head: flag === "head" ? "unknown-revision" : sha,
    });
    const result = cli(args, { cwd });
    expect(result, `git rev-parse for an unknown --${flag}`).toEqual({
      status: 1,
      stdout: "",
      stderr: `check:pr-body: git rev-parse failed for --${flag} unknown-revision\n`,
    });
  });
});

function gitOverride({ cwd, script }: { cwd: string; script: string }): NodeJS.ProcessEnv {
  writeFileSync(join(cwd, "git"), `#!/bin/bash\n${script}\nexec "$REAL_GIT" "$@"\n`, {
    mode: 0o755,
  });
  return {
    ...process.env,
    PATH: `${cwd}:${process.env.PATH ?? ""}`,
    REAL_GIT: execFileSync("which", ["git"], { encoding: "utf8" }).trim(),
  };
}

it("reports a Git show failure for a listed ledger file", () => {
  withRepo((cwd) => {
    mkdirSync(join(cwd, "docs"));
    writeFileSync(join(cwd, LEDGER), issue(854));
    const head = commit({ cwd, message: "add ledger" });
    const object = `${head}:${LEDGER}`;
    expect(
      git({ cwd, args: ["ls-tree", "--name-only", head, "--", LEDGER] }),
      "ledger at head",
    ).toBe(LEDGER);
    writeFileSync(join(cwd, "body.md"), "");
    const env = gitOverride({
      cwd,
      script: `if [[ "$1" == show && "\${@: -1}" == "${object}" ]]; then exit 1; fi`,
    });
    const result = cli(flags("body.md", { base: head }), { cwd, env });
    expect(result, "git show fails for a file listed by git ls-tree").toEqual({
      status: 1,
      stdout: "",
      stderr: `check:pr-body: git show failed for ${object}\n`,
    });
  });
});

it("reports a Git show failure for a listed base lesson", () => {
  withRepo((cwd) => {
    const { base, head, lesson } = deletedLesson(cwd);
    const object = `${base}:${lesson}`;
    writeFileSync(join(cwd, "body.md"), "");
    const env = gitOverride({
      cwd,
      script: `if [[ "$1" == show && "\${@: -1}" == "${object}" ]]; then exit 1; fi`,
    });
    const result = cli(flags("body.md", { base, head }), { cwd, env });
    expect(result, "git show fails for a lesson listed at the base").toEqual({
      status: 1,
      stdout: "",
      stderr: `check:pr-body: git show failed for ${object}\n`,
    });
  });
});

function unrelatedCommits(cwd: string): { base: string; head: string } {
  git({ cwd, args: ["commit", "--allow-empty", "-qm", "base history"] });
  const base = git({ cwd, args: ["rev-parse", "HEAD"] });
  git({ cwd, args: ["checkout", "-q", "--orphan", "other"] });
  git({ cwd, args: ["commit", "--allow-empty", "-qm", "head history"] });
  return { base, head: git({ cwd, args: ["rev-parse", "HEAD"] }) };
}

it("reports a Git diff failure for unrelated commits", () => {
  withRepo((cwd) => {
    const { base, head } = unrelatedCommits(cwd);
    writeFileSync(join(cwd, "body.md"), "");
    const result = cli(flags("body.md", { base, head }), { cwd });
    expect(result, "git diff with no merge base").toEqual({
      status: 1,
      stdout: "",
      stderr: `check:pr-body: git diff failed for ${base}...${head}\n`,
    });
  });
});

it("reports a Git failure to list head lessons", () => {
  withRepo((cwd) => {
    git({ cwd, args: ["commit", "--allow-empty", "-qm", "initial commit"] });
    const head = git({ cwd, args: ["rev-parse", "HEAD"] });
    writeFileSync(join(cwd, "body.md"), "");
    const env = gitOverride({
      cwd,
      script: 'if [[ "$1" == ls-tree && "${@: -1}" == docs/lessons-learned ]]; then exit 1; fi',
    });
    const result = cli(flags("body.md", { base: head }), { cwd, env });
    expect(result, "git ls-tree for head lessons").toEqual({
      status: 1,
      stdout: "",
      stderr: `check:pr-body: git ls-tree failed for lessons at ${head}\n`,
    });
  });
});

it("runs the documented pnpm command without a delimiter", () => {
  withRepo((cwd) => {
    git({ cwd, args: ["commit", "--allow-empty", "-qm", "initial commit"] });
    const head = git({ cwd, args: ["rev-parse", "HEAD"] });
    const body = join(cwd, "body.md");
    writeFileSync(body, "");
    const result = spawnSync("pnpm", ["check:pr-body", ...flags(body, { base: head })], {
      cwd: ROOT,
      env: { ...process.env, GIT_DIR: join(cwd, ".git"), GIT_WORK_TREE: cwd },
      encoding: "utf8",
    });
    expect(result.status, `W2e command output: ${result.stderr}`).toBe(0);
  });
});

function workflowText(): string {
  try {
    return readFileSync(WORKFLOW, "utf8");
  } catch {
    return "";
  }
}

function workflowSettings(workflow = workflowText()): string {
  return workflow.replace(/^[ \t]*(?:#[^\n]*)?\n/gm, "");
}

function runScript(workflow: string): string {
  const [, script = ""] = /^ {8}run: \|\n((?: {10}[^\n]*\n|\n)*)/m.exec(workflow) ?? [];
  return script.replace(/^ {10}/gm, "");
}

it("configures the PR workflow as approved", () => {
  const source = workflowText();
  const workflow = workflowSettings(source);
  const script = runScript(source);
  expect(workflow, "pull request event types and target branch").toContain(
    "  pull_request:\n    branches: [main]\n    types: [opened, edited, synchronize, reopened]",
  );
  expect(workflow, "pull request target trigger").not.toContain("pull_request_target");
  expect(workflow, "one concurrency group per PR").toContain(
    "\nconcurrency:\n  group: pr-body-${{ github.event.pull_request.number }}\n  cancel-in-progress: true\n",
  );
  expect(workflow, "job timeout").toContain("    timeout-minutes: 5\n");
  expect(workflow, "dependabot PR author").toContain(
    "    if: github.event.pull_request.user.login != 'dependabot[bot]'",
  );
  expect(workflow, "checkout fetches full history").toMatch(
    /uses: actions\/checkout@[^\n]+\n {8}with:\n {10}fetch-depth: 0\n/,
  );
  expect(workflow, "checkout ref override").not.toMatch(/^\s+ref:/m);
  expect(workflow.match(/^\s+(?:- )?run:/gm), "one run step").toHaveLength(1);
  expect(workflow, "default shell").not.toMatch(/^\s+shell:/m);
  expect(workflow, "body from the event environment").toContain(
    "BODY: ${{ github.event.pull_request.body }}",
  );
  expect(workflow, "base tip from the event environment").toContain(
    "BASE_TIP: ${{ github.event.pull_request.base.sha }}",
  );
  expect(workflow, "head from the event environment").toContain(
    "HEAD: ${{ github.event.pull_request.head.sha }}",
  );
  expect(workflow, "PR number from the event environment").toContain(
    "PR_NUMBER: ${{ github.event.pull_request.number }}",
  );
  expect(script, "merge-base must run before the check").toMatch(
    /^BASE=\$\(git merge-base "\$BASE_TIP" "\$HEAD"\)$[\s\S]*pnpm check:pr-body/m,
  );
  expect(script, "merge-base assignment uses the default shell error handling").not.toMatch(
    /\|\| true|\bexport\b|\$GITHUB_ENV/,
  );
  expect(script, "quoted body write").toContain("printf '%s' \"$BODY\"");
});

it("grants only read access to contents in the PR workflow", () => {
  const blocks = workflowSettings().match(/^ *permissions:[^\n]*\n(?:^ +[^\n]+\n?)*/gm);
  expect(blocks, "workflow permissions contain only contents: read").toEqual([
    "permissions:\n  contents: read\n",
  ]);
});

it("disables credential persistence in the PR checkout step", () => {
  const checkout = workflowSettings()
    .split(/^ {6}- /m)
    .find((step) => step.startsWith("uses: actions/checkout@"));
  const inputs = /^ {8}with:\n((?:^ {10}[^\n]*\n)*)/m.exec(checkout ?? "")?.[1];
  const credentials = inputs?.match(/^ {10}persist-credentials:[^\n]*$/gm);
  expect(credentials, "checkout sets persist-credentials to false").toEqual([
    "          persist-credentials: false",
  ]);
});

it("keeps event expressions outside workflow shell scripts", () => {
  expect(runScript(workflowText()), "run step exists").not.toBe("");
  expect(runScript(workflowText()), "no expression in the run step").not.toContain("${{");
});

it("stops the workflow before pnpm when merge-base fails", () => {
  withRepo((cwd) => {
    const { base, head } = unrelatedCommits(cwd);
    const called = join(cwd, "pnpm-called");
    writeFileSync(join(cwd, "pnpm"), '#!/bin/bash\n: > "$PNPM_CALLED"\n', { mode: 0o755 });
    writeFileSync(join(cwd, "npm"), "#!/bin/bash\nexit 0\n", { mode: 0o755 });
    const result = spawnSync("bash", ["-e", "-c", runScript(workflowText())], {
      cwd,
      env: {
        ...process.env,
        BASE_TIP: base,
        HEAD: head,
        PATH: `${cwd}:${process.env.PATH ?? ""}`,
        PNPM_CALLED: called,
        RUNNER_TEMP: cwd,
      },
      encoding: "utf8",
    });
    let ran = true;
    try {
      readFileSync(called);
    } catch {
      ran = false;
    }
    expect(ran, "pnpm was called after a failed merge-base").toBe(false);
    expect(result.status, "merge-base failure must make the workflow step fail").toBe(1);
  });
});
