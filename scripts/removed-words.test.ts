import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { LEDGER_FILES } from "./lib/records-counts.ts";

const COMMAND = fileURLToPath(new URL("./removed-words.ts", import.meta.url));
const [LEDGER, ARCHIVE] = LEDGER_FILES;
const PLAN = "docs/plans/example.md";
const OTHER_PLAN = "docs/plans/other.md";
const ROW = "| DQ-001 | Keep these facts |";

function git({ cwd, args }: { cwd: string; args: string[] }): string {
  return execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
}

function withRepo(run: (cwd: string) => void): void {
  const cwd = mkdtempSync(join(tmpdir(), "removed-words-test-"));
  try {
    git({ cwd, args: ["init", "-q"] });
    git({ cwd, args: ["config", "user.name", "Removed words test"] });
    git({ cwd, args: ["config", "user.email", "removed-words@example.invalid"] });
    mkdirSync(join(cwd, "docs", "plans"), { recursive: true });
    run(cwd);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

function snapshot(cwd: string, files: Record<string, string>): string {
  for (const [path, text] of Object.entries(files)) writeFileSync(join(cwd, path), text);
  git({ cwd, args: ["add", "-A"] });
  git({ cwd, args: ["commit", "--allow-empty", "-qm", "snapshot"] });
  return git({ cwd, args: ["rev-parse", "HEAD"] });
}

function cli(args: string[], options: { cwd?: string; env?: NodeJS.ProcessEnv } = {}) {
  const result = spawnSync(process.execPath, [COMMAND, ...args], { ...options, encoding: "utf8" });
  if (result.error) throw result.error;
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

function compare({
  cwd,
  base,
  head,
  files = [],
}: {
  cwd: string;
  base: string;
  head: string;
  files?: string[];
}): string {
  const result = cli(["--base", base, "--head", head, ...files], { cwd });
  expect(result.status, result.stderr).toBe(0);
  expect(result.stderr).toBe("");
  return result.stdout;
}

it("reports a missing flag", () => {
  expect(cli(["--head", "HEAD"]), "missing --base reports its own error").toEqual({
    status: 1,
    stdout: "",
    stderr: "records:removed-words: missing --base\n",
  });
});

it("reports an unknown flag", () => {
  const result = cli(["--unknown"]);
  expect(result.stderr, "unknown option reports its own error").toContain(
    "records:removed-words: Unknown option '--unknown'",
  );
  expect(result).toMatchObject({ status: 1, stdout: "" });
});

it("reports a commit that does not exist", () => {
  withRepo((cwd) => {
    const base = snapshot(cwd, { [PLAN]: "Plan\n" });
    const result = cli(["--base", base, "--head", "missing-commit"], { cwd });
    expect(result.stderr, "missing head commit reports its own error").toContain(
      "records:removed-words: git rev-parse failed for --head missing-commit",
    );
    expect(result).toMatchObject({ status: 1, stdout: "" });
  });
});

it("reports a Git no-index exit above one", () => {
  withRepo((cwd) => {
    const base = snapshot(cwd, { [LEDGER]: `${ROW}\n` });
    const head = snapshot(cwd, { [LEDGER]: "| DQ-001 | Keep |\n" });
    const realGit = execFileSync("which", ["git"], { encoding: "utf8" }).trim();
    writeFileSync(
      join(cwd, "git"),
      '#!/bin/sh\nif [ "$1" = diff ] && [ "$2" = --no-index ]; then exit 2; fi\nexec "$REAL_GIT" "$@"\n',
      { mode: 0o755 },
    );
    const env = { ...process.env, PATH: `${cwd}:${process.env.PATH ?? ""}`, REAL_GIT: realGit };
    const result = cli(["--base", base, "--head", head], { cwd, env });
    expect(result, "no-index exit 2 reports the affected row").toEqual({
      status: 1,
      stdout: "",
      stderr: "records:removed-words: git diff --no-index failed for DQ-001 (exit 2)\n",
    });
  });
});

it("prints nothing for a selected unchanged file", () => {
  withRepo((cwd) => {
    const base = snapshot(cwd, {
      [PLAN]: "Keep this sentence.\n",
      [OTHER_PLAN]: "Remove this sentence.\n",
    });
    const head = snapshot(cwd, { [OTHER_PLAN]: "" });
    expect(compare({ cwd, base, head, files: [PLAN] }), "unchanged file has no output").toBe("");
  });
});

it.each(["docs", ".", "docs/"])("rejects folder path %s", (path) => {
  withRepo((cwd) => {
    const base = snapshot(cwd, { [LEDGER]: `${ROW}\n`, [PLAN]: "Old plan.\n" });
    const head = snapshot(cwd, { [LEDGER]: "| DQ-001 | Keep facts |\n", [PLAN]: "Plan.\n" });
    const result = cli(["--base", base, "--head", head, path], { cwd });
    expect(result, "folder rejection has no output").toEqual({
      status: 1,
      stdout: "",
      stderr: `records:removed-words: path is a folder: ${path}\n`,
    });
  });
});

it("rejects a path that is a file at the base and a folder at the head", () => {
  withRepo((cwd) => {
    const base = snapshot(cwd, { [PLAN]: "Old plan.\n" });
    rmSync(join(cwd, PLAN));
    mkdirSync(join(cwd, PLAN));
    const head = snapshot(cwd, { [`${PLAN}/part.md`]: "New plan.\n" });
    const result = cli(["--base", base, "--head", head, PLAN], { cwd });
    expect(result, "folder at one commit prevents comparison").toEqual({
      status: 1,
      stdout: "",
      stderr: `records:removed-words: path is a folder: ${PLAN}\n`,
    });
  });
});

it.each(["docs/plans/typo.md", "docs/plans/*.md"])("rejects missing file path %s", (path) => {
  withRepo((cwd) => {
    const base = snapshot(cwd, { [LEDGER]: `${ROW}\n`, [PLAN]: "Old plan.\n" });
    const head = snapshot(cwd, { [LEDGER]: "| DQ-001 | Keep facts |\n", [PLAN]: "Plan.\n" });
    const result = cli(["--base", base, "--head", head, path], { cwd });
    expect(result, "missing path rejection has no output").toEqual({
      status: 1,
      stdout: "",
      stderr: `records:removed-words: path names no file at either commit: ${path}\n`,
    });
  });
});

it("finds a base-only file with spaces in its name", () => {
  withRepo((cwd) => {
    const path = "docs/plans/old plan.md";
    const base = snapshot(cwd, { [path]: "Old plan.\n" });
    rmSync(join(cwd, path));
    const head = snapshot(cwd, {});
    const result = cli(["--base", base, "--head", head, path], { cwd });
    expect(result, "base-only file is compared").toEqual({
      status: 0,
      stdout: `${path}\n  Old plan.\n`,
      stderr: "",
    });
  });
});

it("finds a head-only file", () => {
  withRepo((cwd) => {
    const base = snapshot(cwd, {});
    const head = snapshot(cwd, { [PLAN]: "New plan.\n" });
    const result = cli(["--base", base, "--head", head, PLAN], { cwd });
    expect(result, "head-only file is accepted without removed runs").toEqual({
      status: 0,
      stdout: "",
      stderr: "",
    });
  });
});

it("prints nothing for a deleted file that contains only whitespace", () => {
  withRepo((cwd) => {
    const base = snapshot(cwd, { [PLAN]: "   \n" });
    rmSync(join(cwd, PLAN));
    const head = snapshot(cwd, {});
    expect(compare({ cwd, base, head }), "whitespace-only removal has no label or run").toBe("");
  });
});

it("indents removed runs under ledger and file labels", () => {
  withRepo((cwd) => {
    const base = snapshot(cwd, {
      [LEDGER]: "| DQ-001 | Keep status.md facts |\n",
      [PLAN]: "Keep DQ-001 facts.\n",
    });
    const head = snapshot(cwd, {
      [LEDGER]: "| DQ-001 | Keep facts |\n",
      [PLAN]: "Keep facts.\n",
    });
    expect(compare({ cwd, base, head }), "run text is distinct from both kinds of label").toBe(
      `DQ-001\n  status.md\n${PLAN}\n  DQ-001\n`,
    );
  });
});

it("prints the words that a shortened ledger row lost", () => {
  withRepo((cwd) => {
    const base = snapshot(cwd, { [LEDGER]: `${ROW}\n` });
    const head = snapshot(cwd, { [LEDGER]: "| DQ-001 | Keep facts |\n" });
    expect(compare({ cwd, base, head }), "row words removed by Git exit 1").toBe(
      "DQ-001\n  these\n",
    );
  });
});

it("prints nothing when a row moves unchanged to the archive", () => {
  withRepo((cwd) => {
    const base = snapshot(cwd, { [LEDGER]: `${ROW}\n` });
    const head = snapshot(cwd, { [LEDGER]: "", [ARCHIVE]: `${ROW}\n` });
    expect(compare({ cwd, base, head }), "unchanged archive move has no output").toBe("");
  });
});

it.each(["dot", "parent", "absolute"] as const)("treats a %s path alias as the ledger", (alias) => {
  withRepo((cwd) => {
    const aliases = {
      dot: `./${LEDGER}`,
      parent: `docs/plans/../../${LEDGER}`,
      absolute: join(cwd, LEDGER),
    };
    const base = snapshot(cwd, { [LEDGER]: `${ROW}\n` });
    const head = snapshot(cwd, { [LEDGER]: "", [ARCHIVE]: `${ROW}\n` });
    expect(
      compare({ cwd, base, head, files: [aliases[alias]] }),
      "ledger path alias does not also report a file diff",
    ).toBe("");
  });
});

it("prints every word of a deleted ledger row", () => {
  withRepo((cwd) => {
    const base = snapshot(cwd, { [LEDGER]: `${ROW}\n` });
    rmSync(join(cwd, LEDGER));
    const head = snapshot(cwd, {});
    expect(compare({ cwd, base, head }), "deleted row prints all its text").toBe(
      `DQ-001\n  ${ROW}\n`,
    );
  });
});

it("prints nothing for a new ledger row", () => {
  withRepo((cwd) => {
    const base = snapshot(cwd, { [LEDGER]: "" });
    const head = snapshot(cwd, { [LEDGER]: `${ROW}\n` });
    expect(compare({ cwd, base, head }), "new ledger row has no output").toBe("");
  });
});

it("prints the words that a shortened plan sentence lost", () => {
  withRepo((cwd) => {
    const base = snapshot(cwd, { [PLAN]: "Keep all these facts.\n" });
    const head = snapshot(cwd, { [PLAN]: "Keep facts.\n" });
    expect(compare({ cwd, base, head }), "default plan selection prints the removed words").toBe(
      `${PLAN}\n  all these\n`,
    );
  });
});

it("prints a removed phrase next to a sentence that keeps some words", () => {
  withRepo((cwd) => {
    const base = snapshot(cwd, { [PLAN]: "Keep the facts. The limit applies here.\n" });
    const head = snapshot(cwd, { [PLAN]: "Keep these facts.\n" });
    expect(compare({ cwd, base, head }), "partial sentence match keeps both removed runs").toBe(
      `${PLAN}\n  the\n  The limit applies here.\n`,
    );
  });
});
