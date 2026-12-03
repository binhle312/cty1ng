import { constants } from "node:buffer";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { LEDGER_FILES, type LedgerFile } from "./lib/records-counts.ts";
import { changedLedgerRows, removedRuns, WORD_DIFF_OPTIONS } from "./lib/removed-words.ts";

const PLAN_PATHSPEC = ":(top,glob)docs/plans/*.md";

function git(
  args: string[],
  { failure, noIndex = false }: { failure: string; noIndex?: boolean },
): string {
  const result = spawnSync("git", args, {
    encoding: "utf8",
    maxBuffer: constants.MAX_STRING_LENGTH,
  });
  if (result.error !== undefined) throw new Error(`${failure}: ${result.error.message}`);
  if (result.status === 0 || (noIndex && result.status === 1)) return result.stdout;
  const outcome = result.signal === null ? `exit ${result.status}` : `signal ${result.signal}`;
  const detail = result.stderr.trim();
  throw new Error(`${failure} (${outcome})${detail === "" ? "" : `: ${detail}`}`);
}

function resolveCommit(flag: "base" | "head", revision: string | undefined): string {
  if (revision === undefined || revision === "") throw new Error(`missing --${flag}`);
  return git(["rev-parse", "--verify", "--end-of-options", `${revision}^{commit}`], {
    failure: `git rev-parse failed for --${flag} ${revision}`,
  }).trim();
}

function explicitFile({ path, base, head }: { path: string; base: string; head: string }): string {
  const missing = `path names no file at either commit: ${path}`;
  if (path === "") throw new Error(missing);
  const folder = `path is a folder: ${path}`;
  const absolute = resolve(path);
  if (absolute === process.cwd()) throw new Error(folder);
  // A directory suffix makes ls-tree list children. Query the directory entry itself.
  const directorySuffix = /(?:^|\/)\.{1,2}$|\/$/.test(path);
  const lookup = directorySuffix ? absolute : path;
  const entries = [base, head].flatMap((commit) => {
    return git(
      [
        "--literal-pathspecs",
        "ls-tree",
        "--full-tree",
        "-z",
        "--format=%(objecttype)%x09%(path)",
        commit,
        "--",
        lookup,
      ],
      { failure: `git ls-tree failed for ${commit}:${path}` },
    ).split("\0");
  });
  if (entries.some((entry) => entry.startsWith("tree\t"))) throw new Error(folder);
  const blob = "blob\t";
  const entry = entries.find((item) => item.startsWith(blob));
  if (entry === undefined || directorySuffix) throw new Error(missing);
  return entry.slice(blob.length);
}

function ledgerAt(commit: string): LedgerFile[] {
  return LEDGER_FILES.map((path) => {
    const found = git(["ls-tree", "--full-tree", "--name-only", "-z", commit, "--", path], {
      failure: `git ls-tree failed for ${commit}:${path}`,
    });
    const object = `${commit}:${path}`;
    const text =
      found === "" ? "" : git(["show", object], { failure: `git show failed for ${object}` });
    return { path, text };
  });
}

function ledgerDiffs(rows: ReturnType<typeof changedLedgerRows>): string[] {
  if (rows.length === 0) return [];
  const dir = mkdtempSync(join(tmpdir(), "records-removed-words-"));
  const baseFile = join(dir, "base");
  const headFile = join(dir, "head");
  try {
    return rows.flatMap(({ id, base, head }) => {
      writeFileSync(baseFile, `${base}\n`);
      writeFileSync(headFile, head === "" ? "" : `${head}\n`);
      const diff = git(["diff", "--no-index", ...WORD_DIFF_OPTIONS, "--", baseFile, headFile], {
        failure: `git diff --no-index failed for ${id}`,
        noIndex: true,
      });
      return report({ label: id, diff });
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function report({ label, diff }: { label: string; diff: string }): string[] {
  const words = removedRuns(diff);
  return words.length === 0 ? [] : [label, ...words.map((word) => `  ${word}`)];
}

function run(): string[] {
  const { values, positionals } = parseArgs({
    options: { base: { type: "string" }, head: { type: "string" } },
    allowPositionals: true,
  });
  const base = resolveCommit("base", values.base);
  const head = resolveCommit("head", values.head);
  const paths =
    positionals.length === 0
      ? git(["diff", "--name-only", "--no-renames", "-z", base, head, "--", PLAN_PATHSPEC], {
          failure: "git diff failed to list changed plans",
        }).split("\0")
      : positionals.map((path) => explicitFile({ path, base, head }));
  const lines = ledgerDiffs(changedLedgerRows({ base: ledgerAt(base), head: ledgerAt(head) }));
  const fileLines = [...new Set(paths)].flatMap((path) => {
    if (path === "" || LEDGER_FILES.some((ledger) => ledger === path)) return [];
    const diff = git(
      ["--literal-pathspecs", "diff", ...WORD_DIFF_OPTIONS, base, head, "--", path],
      {
        failure: `git diff failed for ${path}`,
      },
    );
    return report({ label: path, diff });
  });
  return lines.concat(fileLines);
}

try {
  const lines = run();
  if (lines.length > 0) process.stdout.write(`${lines.join("\n")}\n`);
} catch (error) {
  console.error(`records:removed-words: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
