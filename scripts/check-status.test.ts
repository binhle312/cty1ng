import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkStatus, readStatusWordLimit } from "./lib/check-status.ts";

const WORD_LIMIT_PROBLEM = "STATUS_MD_WORD_LIMIT must be a positive whole number";

function checkFiles(statusMd: string, wordLimit: bigint): string[] {
  return checkStatus({ statusMd, followUpsMd: "", wordLimit });
}

function runStatusCli(input: { statusMd: string; followUpsMd?: string; wordLimit?: string }) {
  const repo = mkdtempSync(join(tmpdir(), "check-status-cli-"));
  try {
    mkdirSync(join(repo, "docs"));
    writeFileSync(join(repo, "docs/status.md"), input.statusMd);
    writeFileSync(join(repo, "docs/follow-ups.md"), input.followUpsMd ?? "# Follow-ups\n");
    const script = join(import.meta.dirname, "check-status.ts");
    const env = { ...process.env };
    if (input.wordLimit === undefined) delete env.STATUS_MD_WORD_LIMIT;
    else env.STATUS_MD_WORD_LIMIT = input.wordLimit;
    return spawnSync(process.execPath, [script], { cwd: repo, env, encoding: "utf8" });
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
}

describe("status word limit", () => {
  it("reports the word count above the limit", () => {
    const problems = checkFiles(" alpha\tbeta\ngamma ", 2n);
    expect(problems, "word count above limit").toEqual([
      "docs/status.md has 3 words, above the limit of 2",
    ]);
  });

  it("a file at the limit passes", () => {
    const problems = checkFiles(" \talpha\nbeta  ", 2n);
    expect(problems, "at the word limit").toEqual([]);
  });

  it("limits only the status file", () => {
    const problems = checkStatus({ statusMd: "", followUpsMd: "alpha beta gamma", wordLimit: 1n });
    expect(problems, "word limit on empty status only").toEqual([]);
  });

  it("reads the limit from the environment", () => {
    expect(readStatusWordLimit({ STATUS_MD_WORD_LIMIT: "37" }), "configured limit").toEqual({
      kind: "limit",
      limit: 37n,
    });
  });

  it("uses the default when the variable is unset", () => {
    expect(readStatusWordLimit({}), "unset variable").toEqual({ kind: "limit", limit: 2000n });
  });

  it("rejects a value that is not a positive whole number", () => {
    for (const value of ["", "0", "-1", "2000.5", "abc"]) {
      const result = readStatusWordLimit({ STATUS_MD_WORD_LIMIT: value });
      expect.soft(result, JSON.stringify(value)).toEqual({
        kind: "problem",
        problem: WORD_LIMIT_PROBLEM,
      });
    }
  });

  it("matches the default in the CI gates documentation", () => {
    const testing = readFileSync(new URL("../docs/testing.md", import.meta.url), "utf8");
    const limit = readStatusWordLimit({});
    const expected = limit.kind === "limit" ? String(limit.limit) : limit.problem;
    const documents: [label: string, text: string][] = [
      ["checked-out documentation", testing],
      ["CRLF documentation", testing.replace(/\r?\n/g, "\r\n")],
    ];
    for (const [label, text] of documents) {
      const gates = /^## 4\. CI gates\r?\n([\s\S]*?)^## 5\./m.exec(text)?.[1];
      const documented = /`STATUS_MD_WORD_LIMIT` \(default (\d+)\)/.exec(gates ?? "")?.[1];
      expect.soft(documented, label).toBe(expected);
    }
  });

  it("the CLI rejects the 11-word fixture at limit 10 and passes it when unset", () => {
    const statusMd = "one two three four five six seven eight nine ten eleven\n";
    const fallback = runStatusCli({ statusMd });
    const configured = runStatusCli({ statusMd, wordLimit: "10" });
    const results = {
      default: [fallback.status, fallback.stdout.trim()],
      configured: [configured.status, configured.stderr],
    };
    expect(results, "CLI word limits").toEqual({
      default: [0, "check:status: ok"],
      configured: [
        1,
        expect.stringContaining("docs/status.md has 11 words, above the limit of 10"),
      ],
    });
  });

  it("the CLI rejects an invalid environment limit", () => {
    const result = runStatusCli({ statusMd: "# Status\n", wordLimit: "abc" });
    expect([result.status, result.stderr], "CLI invalid word limit").toEqual([
      1,
      expect.stringContaining(WORD_LIMIT_PROBLEM),
    ]);
  });
});

it("the CLI reports a typed measure from the follow-up file", () => {
  const result = runStatusCli({
    statusMd: "# Status\n",
    followUpsMd: "# Follow-ups\n\nA count of 3 bytes\n",
  });
  expect([result.status, result.stderr], "CLI follow-up measure").toEqual([
    1,
    expect.stringContaining('docs/follow-ups.md:3: typed measure "3 bytes".'),
  ]);
});

it("names the follow-up file and line for a typed measure", () => {
  const problems = checkStatus({
    statusMd: "# Status\n",
    followUpsMd: "# Follow-ups\n\nA count of 3 bytes\n",
    wordLimit: 20n,
  });
  expect(problems, "follow-up measure location").toContainEqual(
    expect.stringContaining('docs/follow-ups.md:3: typed measure "3 bytes".'),
  );
});

describe("checkStatus", () => {
  it("quotes the measures in the case table", () => {
    const cases: [input: string, measures: string[]][] = [
      ["89,987 bytes", ["89,987 bytes"]],
      ["80,000-byte", ["80,000-byte"]],
      ["1 byte", ["1 byte"]],
      ["3 Bytes", ["3 Bytes"]],
      ["90 KB", ["90 KB"]],
      ["78 rows", ["78 rows"]],
      ["12 row", ["12 row"]],
      ["1 token", ["1 token"]],
      ["120,000 tokens", ["120,000 tokens"]],
      ["1.5 tokens", ["1.5 tokens"]],
      ["1 row and 2 tokens", ["1 row", "2 tokens"]],
      ["3 bytes", ["3 bytes"]],
      ["_12 rows_", ["12 rows"]],
      ["__80,000-byte__", ["80,000-byte"]],
      ["*12 rows*", ["12 rows"]],
      [".5 KB", [".5 KB"]],
      ["78 rows 90 KB", ["78 rows", "90 KB"]],
      ["78 rows, 90 KB", ["78 rows", "90 KB"]],
      ["78 rows,90 KB", ["78 rows", "90 KB"]],
      ["78 rows;90 KB", ["78 rows", "90 KB"]],
      ["[78 rows][90 KB]", ["78 rows", "90 KB"]],
      ["#151", []],
      ["2026-11-24", []],
      ["DQ-570", []],
      ["§7 step 6", []],
      ["Q1 A", []],
      ["PR 5", []],
      ["M2b", []],
      ["fa19669", []],
      ["15 words", []],
      ["1 MB", []],
      ["48-line", []],
      ["rowspan", []],
      ["5 rowers", []],
      ["1,50 rows", ["50 rows"]],
      ["v1.5 KB", []],
      ["5 row2", []],
      ["9,876,543.25-ToKeNs", ["9,876,543.25-ToKeNs"]],
      ["1 byte, 2 BYTES, 3 KB, 4 kB", ["1 byte", "2 BYTES", "3 KB", "4 kB"]],
      ["1 row, 2-ROWS, 1 token, 2 tOkEnS", ["1 row", "2-ROWS", "1 token", "2 tOkEnS"]],
      ["#151, 2026-11-24, DQ-570, §7 step 6, Q1 A, PR 5, M2b, fa19669", []],
      ["15 words, 1 MB, 48-line, rowspan, 5 rowers", []],
      ["[#151](https://example.invalid/pull/151) and `fa19669` and `15 words`", []],
      ["[12 rows](record.md) and `4 KB`", ["12 rows", "4 KB"]],
      ["[reference](doc.md#step-2-rows-to-keep)", ["2-rows"]],
      ["[guide](docs/v2/151) and `issue/151`", []],
      ["bytes: 89,987 and 90 MB and 12 lines and 55 issues", []],
      ["1.5 tokens (last line, no newline)", ["1.5 tokens"]],
      ["_1.5 tokens_ and **90 KB**", ["1.5 tokens", "90 KB"]],
      ["result,12 rows", ["12 rows"]],
      ["12 rows", ["12 rows"]],
      ["80,000 bytes", ["80,000 bytes"]],
      ["PR #151,90 KB", ["90 KB"]],
      ["DQ-570,90 KB", ["90 KB"]],
      ["1,,50 rows", ["50 rows"]],
      ["10..12 rows", ["12 rows"]],
      ["10...12 rows", ["12 rows"]],
      ["10..1.5 tokens", ["1.5 tokens"]],
      ["10..89,987 bytes", ["89,987 bytes"]],
      [
        "| Move §2 to §4 (the milestone view, the PR register and the old snapshots) and the prevention actions of `docs/delivery-quality.md` to files of their own, and keep the 80,000-byte limit (owner, 2026-11-24). It changes `AGENTS.md` §9, so its plan comes first | [#151](https://github.com/binhle312/cty1ng/pull/151): the ledger is still above 80,000 bytes after the move | A PR after #151, with a plan that the owner approves |",
        ["80,000-byte", "80,000 bytes"],
      ],
    ];
    const probeMeasures = [
      "78 rows",
      "90 KB",
      "1.5 tokens",
      "89,987 bytes",
      "80,000-byte",
      "1 byte",
      "3 Bytes",
      "12 row",
      "120,000 tokens",
      "1 token",
      ".5 KB",
    ];
    const separators = ["\t", "/", ")(", '"', "|", ":", " ", ", ", ",", ";", "]["];
    const casesByInput = new Map(cases);
    for (const separator of separators) {
      for (const first of probeMeasures) {
        for (const second of probeMeasures) {
          const input = first + separator + second;
          if (!casesByInput.has(input)) casesByInput.set(input, [first, second]);
        }
      }
    }
    const notes = "# Status\n\n## Now\n\n";
    for (const [input, measures] of casesByInput) {
      const problems = checkFiles(notes + input, 200n);
      const quotedMeasures = problems.map((problem) => problem.match(/"([^"]+)"/)?.[1]);
      expect.soft(quotedMeasures, input).toEqual(measures);
    }
  });

  it("rejects a typed byte count", () => {
    const inputs = [
      "89,987 bytes; 80,000-byte; 1 byte; 3 Bytes; 90 KB",
      "__80,000-byte__",
      ".5 KB",
    ];
    const problems = inputs.map((input) => checkFiles(input, 200n));
    expect(problems, "byte measures").toEqual([
      [
        expect.stringContaining('"89,987 bytes"'),
        expect.stringContaining('"80,000-byte"'),
        expect.stringContaining('"1 byte"'),
        expect.stringContaining('"3 Bytes"'),
        expect.stringContaining('"90 KB"'),
      ],
      [expect.stringContaining('"80,000-byte"')],
      [expect.stringContaining('".5 KB"')],
    ]);
  });

  it("rejects a typed row or token count", () => {
    const inputs = [
      "78 rows; 12 row; 1 token; 120,000 tokens; 1.5 tokens",
      "_12 rows_",
      "*12 rows*",
    ];
    const problems = inputs.map((input) => checkFiles(input, 200n));
    expect(problems, "row and token measures").toEqual([
      [
        expect.stringContaining('"78 rows"'),
        expect.stringContaining('"12 row"'),
        expect.stringContaining('"1 token"'),
        expect.stringContaining('"120,000 tokens"'),
        expect.stringContaining('"1.5 tokens"'),
      ],
      [expect.stringContaining('"12 rows"')],
      [expect.stringContaining('"12 rows"')],
    ]);
  });

  it("names the line number and the measure", () => {
    const statusMd = "# Status\n\n## Now\n1 row and 2 tokens\n\n## Next\n\n3 bytes";
    const problems = checkFiles(statusMd, 200n);
    const fix =
      "link to the record or the rule that owns the value (One home for each fact, `docs/workflows/pull-request.md`)";
    expect(problems, "measure locations and fix").toEqual([
      `docs/status.md:4: typed measure "1 row". ${fix}`,
      `docs/status.md:4: typed measure "2 tokens". ${fix}`,
      `docs/status.md:8: typed measure "3 bytes". ${fix}`,
    ]);
  });

  it("permits numbers that are not measures", () => {
    const statusMd =
      "#151, 2026-11-24, DQ-570, §7 step 6, Q1 A, PR 5, M2b, fa19669, " +
      "15 words, 1 MB, 48-line, rowspan, 5 rowers. Control: 12 rows.";
    const problems = checkFiles(statusMd, 200n);
    expect(problems, "only the control is a measure").toEqual([
      expect.stringContaining('"12 rows"'),
    ]);
  });
});
