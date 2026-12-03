import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { checkPrBody } from "./lib/pr-body.ts";
import { isLessonPath, LEDGER_FILES, LESSONS_DIR, type LedgerFile } from "./lib/records-counts.ts";

function git(args: string[]): string | undefined {
  const result = spawnSync("git", args, { encoding: "utf8", maxBuffer: 2 ** 30 });
  return result.status === 0 ? result.stdout : undefined;
}

function resolveCommit({ flag, revision }: { flag: "base" | "head"; revision: string }): string {
  const commit = git(["rev-parse", "--verify", "--end-of-options", `${revision}^{commit}`]);
  if (commit === undefined) throw new Error(`git rev-parse failed for --${flag} ${revision}`);
  return commit.trim();
}

function gitFile({ commit, path }: { commit: string; path: string }): LedgerFile {
  const object = `${commit}:${path}`;
  const text = git(["show", "--end-of-options", object]);
  if (text !== undefined) return { path, text };
  const found = git([
    "ls-tree",
    "-z",
    "--name-only",
    "--full-tree",
    "--end-of-options",
    commit,
    "--",
    path,
  ]);
  if (found === "") return { path, text: "" };
  throw new Error(`git show failed for ${object}`);
}

function lessonsAt(commit: string): LedgerFile[] {
  const files = git([
    "ls-tree",
    "-r",
    "-z",
    "--name-only",
    "--full-tree",
    "--end-of-options",
    commit,
    "--",
    LESSONS_DIR,
  ]);
  if (files === undefined) throw new Error(`git ls-tree failed for lessons at ${commit}`);
  return files
    .split("\0")
    .filter(isLessonPath)
    .map((path) => gitFile({ commit, path }));
}

function changedBetween({ base, head }: { base: string; head: string }): string[] {
  const range = `${base}...${head}`;
  const changed = git([
    "diff",
    "--name-only",
    "--no-renames",
    "-z",
    "--end-of-options",
    range,
    "--",
  ]);
  if (changed === undefined) throw new Error(`git diff failed for ${range}`);
  return changed.split("\0").filter((path) => path !== "");
}

function required(value: string | undefined, flag: string): string {
  if (value === undefined || value === "") throw new Error(`missing --${flag}`);
  return value;
}

function check(): string[] {
  const { values } = parseArgs({
    options: {
      body: { type: "string" },
      base: { type: "string" },
      head: { type: "string" },
      pr: { type: "string" },
    },
  });
  const bodyPath = required(values.body, "body");
  const baseRevision = required(values.base, "base");
  const headRevision = required(values.head, "head");
  const prNumber = required(values.pr, "pr");
  const pr = Number(prNumber);
  if (!/^\d+$/.test(prNumber) || !Number.isSafeInteger(pr) || pr < 1)
    throw new Error("--pr must be a positive whole number");
  let body: string;
  try {
    body = readFileSync(bodyPath, "utf8");
  } catch {
    throw new Error(`cannot read body file ${bodyPath}`);
  }
  const base = resolveCommit({ flag: "base", revision: baseRevision });
  const head = resolveCommit({ flag: "head", revision: headRevision });
  const ledger = LEDGER_FILES.map((path) => gitFile({ commit: head, path }));
  const baseLedger = LEDGER_FILES.map((path) => gitFile({ commit: base, path }));
  const lessonCommits = head === base ? [head] : [head, base];
  const lessons = lessonCommits.flatMap(lessonsAt);
  const changed = changedBetween({ base, head });
  return checkPrBody({ body, head, pr, changed, ledger, baseLedger, lessons });
}

let problems: string[];
try {
  problems = check();
} catch (error) {
  problems = [`check:pr-body: ${error instanceof Error ? error.message : String(error)}`];
}
for (const problem of problems) console.error(problem);
if (problems.length > 0) process.exitCode = 1;
