import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join, sep } from "node:path";
import { expect, it } from "vitest";
import { fakeGitEnv } from "./fake-git.ts";

const SUBJECT = "fake Git fixture";

function withRepo(run: (cwd: string) => void): void {
  const cwd = mkdtempSync(join(tmpdir(), "fake-git-test-"));
  try {
    execFileSync("git", ["init", "-q"], { cwd });
    execFileSync(
      "git",
      [
        "-c",
        "user.name=Fake Git test",
        "-c",
        "user.email=fake-git@example.invalid",
        "commit",
        "--allow-empty",
        "-qm",
        SUBJECT,
      ],
      { cwd },
    );
    run(cwd);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

it("returns the configured Git failure", () => {
  withRepo((cwd) => {
    const env = fakeGitEnv({
      cwd,
      operation: "rev-parse",
      operand: "HEAD",
      action: { exitCode: 2, stderr: "can't resolve 100%" },
    });
    const { status, stderr } = spawnSync("git", ["rev-parse", "HEAD"], {
      cwd,
      env,
      encoding: "utf8",
    });
    expect({ status, stderr }).toEqual({ status: 2, stderr: "can't resolve 100%\n" });
  });
});

it("uses the fake when cwd already has a non-executable git file", () => {
  withRepo((cwd) => {
    writeFileSync(join(cwd, "git"), "", { mode: 0o644 });
    const env = fakeGitEnv({
      cwd,
      operation: "rev-parse",
      operand: "HEAD",
      action: { exitCode: 2, stderr: "fake Git failure" },
    });
    const { status, stdout, stderr } = spawnSync("git", ["rev-parse", "HEAD"], {
      cwd,
      env,
      encoding: "utf8",
    });
    expect({ status, stdout, stderr }).toEqual({
      status: 2,
      stdout: "",
      stderr: "fake Git failure\n",
    });
  });
});

it("stops the matching Git process with SIGKILL", () => {
  withRepo((cwd) => {
    const env = fakeGitEnv({
      cwd,
      operation: "rev-parse",
      operand: "HEAD",
      action: { signal: "KILL" },
    });
    const { status, signal } = spawnSync("git", ["rev-parse", "HEAD"], { cwd, env });
    expect({ status, signal }).toEqual({ status: null, signal: "SIGKILL" });
  });
});

it("passes a different operand to real Git", () => {
  withRepo((cwd) => {
    const head = execFileSync("git", ["rev-parse", "HEAD"], { cwd, encoding: "utf8" });
    const env = fakeGitEnv({
      cwd,
      operation: "rev-parse",
      operand: "HEAD",
      action: { exitCode: 2 },
    });
    const { status, stdout } = spawnSync("git", ["rev-parse", "HEAD^{commit}"], {
      cwd,
      env,
      encoding: "utf8",
    });
    expect({ status, stdout }).toEqual({ status: 0, stdout: head });
  });
});

it("passes a different operation with the same operand to real Git", () => {
  withRepo((cwd) => {
    const env = fakeGitEnv({
      cwd,
      operation: "rev-parse",
      operand: "HEAD",
      action: { exitCode: 2 },
    });
    const { status, stdout } = spawnSync("git", ["log", "-1", "--format=%s", "HEAD"], {
      cwd,
      env,
      encoding: "utf8",
    });
    expect({ status, stdout }).toEqual({ status: 0, stdout: `${SUBJECT}\n` });
  });
});

it("matches when an option precedes the Git operation", () => {
  withRepo((cwd) => {
    const env = fakeGitEnv({
      cwd,
      operation: "rev-parse",
      operand: "HEAD",
      action: { exitCode: 2 },
    });
    const { status } = spawnSync("git", ["--no-pager", "rev-parse", "HEAD"], { cwd, env });
    expect(status).toBe(2);
  });
});

it("matches when an extra option precedes the operand", () => {
  withRepo((cwd) => {
    const env = fakeGitEnv({
      cwd,
      operation: "rev-parse",
      operand: "HEAD",
      action: { exitCode: 2 },
    });
    const { status } = spawnSync("git", ["rev-parse", "--verify", "HEAD"], { cwd, env });
    expect(status).toBe(2);
  });
});

it("rejects a cwd that contains the PATH delimiter", () => {
  const cwd = mkdtempSync(join(realpathSync.native(tmpdir()), `fake-git${delimiter}test-`));
  try {
    expect(() =>
      fakeGitEnv({ cwd, operation: "rev-parse", operand: "HEAD", action: { exitCode: 2 } }),
    ).toThrow(
      `fakeGitEnv: cwd ${JSON.stringify(cwd)} contains the PATH delimiter ${JSON.stringify(delimiter)}`,
    );
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});

it("rejects a symlink cwd whose real path contains the PATH delimiter", () => {
  withRepo((root) => {
    const directory = join(realpathSync.native(root), `real${delimiter}repo`);
    const child = join(directory, "child");
    const link = join(root, `link${delimiter}dir`);
    mkdirSync(child, { recursive: true });
    symlinkSync(child, link, "dir");
    const cwd = `${link}${sep}..`;
    expect(() =>
      fakeGitEnv({ cwd, operation: "rev-parse", operand: "HEAD", action: { exitCode: 2 } }),
    ).toThrow(
      `fakeGitEnv: cwd ${JSON.stringify(directory)} contains the PATH delimiter ${JSON.stringify(delimiter)}`,
    );
  });
});

it("rejects an exit code outside the integer range 1 to 255", () => {
  withRepo((cwd) => {
    for (const exitCode of [256, -1, 0, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect
        .soft(
          () => fakeGitEnv({ cwd, operation: "rev-parse", operand: "HEAD", action: { exitCode } }),
          `exitCode ${exitCode}`,
        )
        .toThrow(`fakeGitEnv: exitCode must be an integer from 1 to 255, got ${exitCode}`);
    }
  });
});
