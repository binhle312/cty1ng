import { execFileSync } from "node:child_process";
import { closeSync, fchmodSync, openSync, realpathSync, writeFileSync } from "node:fs";
import { delimiter, join, resolve } from "node:path";

const MIN_FAILURE_EXIT_CODE = 1;
const MAX_FAILURE_EXIT_CODE = 255;

type FakeGitAction =
  | { exitCode: number; stderr?: string; signal?: never }
  | { signal: "KILL"; exitCode?: never; stderr?: never };

type FakeGitOptions = {
  cwd: string;
  operation: string;
  operand: string;
  action: FakeGitAction;
};

const fakeGit = `#!/bin/sh
fail_git() {
  if [ "$FAKE_GIT_SIGNAL" = KILL ]; then
    kill -KILL "$$"
  fi
  if [ "\${FAKE_GIT_STDERR+x}" = x ]; then
    printf '%s\\n' "$FAKE_GIT_STDERR" >&2
  fi
  exit "$FAKE_GIT_EXIT_CODE"
}

# These commands use only options without a separate value before the operation.
git_operation=
for arg do
  case "$arg" in
    -*) continue ;;
  esac
  git_operation=$arg
  break
done

if [ "$git_operation" = "$FAKE_GIT_OPERATION" ]; then
  for arg do
    if [ "$arg" = "$FAKE_GIT_OPERAND" ]; then
      fail_git
    fi
  done
fi
exec "$REAL_GIT" "$@"
`;

export function fakeGitEnv({ cwd, operation, operand, action }: FakeGitOptions): NodeJS.ProcessEnv {
  // The native resolver follows symlinks before it applies `..`.
  const directory = realpathSync.native(cwd);
  if (directory.includes(delimiter)) {
    throw new Error(
      `fakeGitEnv: cwd ${JSON.stringify(directory)} contains the PATH delimiter ${JSON.stringify(delimiter)}`,
    );
  }
  const { exitCode } = action;
  if (
    exitCode !== undefined &&
    (!Number.isInteger(exitCode) ||
      exitCode < MIN_FAILURE_EXIT_CODE ||
      exitCode > MAX_FAILURE_EXIT_CODE)
  ) {
    throw new RangeError(
      `fakeGitEnv: exitCode must be an integer from ${MIN_FAILURE_EXIT_CODE} to ${MAX_FAILURE_EXIT_CODE}, got ${exitCode}`,
    );
  }
  const realGit = resolve(
    execFileSync("sh", ["-c", "command -v git"], { encoding: "utf8" }).trimEnd(),
  );
  const file = openSync(join(directory, "git"), "w");
  try {
    writeFileSync(file, fakeGit);
    fchmodSync(file, 0o755);
  } finally {
    closeSync(file);
  }
  return {
    ...process.env,
    PATH: [directory, process.env.PATH].join(delimiter),
    REAL_GIT: realGit,
    FAKE_GIT_OPERATION: operation,
    FAKE_GIT_OPERAND: operand,
    FAKE_GIT_EXIT_CODE: exitCode?.toString(),
    FAKE_GIT_STDERR: action.stderr,
    FAKE_GIT_SIGNAL: action.signal,
  };
}
