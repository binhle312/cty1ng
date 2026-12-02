type FakeGitAction =
  | { exitCode: number; stderr?: string; signal?: never }
  | { signal: "KILL"; exitCode?: never; stderr?: never };

type FakeGitOptions = {
  cwd: string;
  operation: string;
  operand: string;
  action: FakeGitAction;
};

export function fakeGitEnv(_options: FakeGitOptions): NodeJS.ProcessEnv {
  return { ...process.env };
}
