# Records after #161: one rule for the fake Git programs of the tests

Brief: the owner's answer "All A" (2026-12-02) to the second #163 page. In words: the fake Git programs of the tests that find a Git call by the position of an argument get a redesign under `AGENTS.md` §9. One helper finds each call by its Git operation and one argument that the call contains, and each fake of `scripts/removed-words.test.ts` and `scripts/check-pr-body.test.ts` uses it. The redesign has this plan, its test strategy and two review rounds. (#163 page Q12 A)
Checkpoint: plan (a redesign after a review, `AGENTS.md` §9; plans rule 6: its own file)
Approval: owner, 2026-12-02, revision 1: "aprove" (after the plan at `befc0fa`, the two consultant reviews and the advisor's verdict were shown)
Approval: owner, 2026-12-03, revision 2 (the refusals of a `cwd` with the `PATH` delimiter and of an `exitCode` outside 1 to 255, with their two tests): "All A" (Q16 of the third #163 page, after the diff, the two consultant reviews and the advisor's verdict were shown)
Approval: owner, 2026-12-03, revision 3 (the real path of `cwd` and the mode of the fake file, with their two tests; the two more exceptions of FG-5): "Q17: It sounds like a P2 to me. My answer: A", "Q18: A" (the fourth #163 page, after the two consultant reviews and the advisor's verdict were shown)

## Problem

Some tests put a small fake `git` program first on `PATH`. The fake fails one Git call and passes each other call to the real Git. Some fakes find their call by the position of an argument. The fake of the ledger `ls-tree` call reads `$3`, `$5` and `$7`. The others read `$1`, `$2` or the last argument. If the command adds an option before that position, the fake stops firing, and the test fails although the command is correct. `e24d44a` fixed one such fake. Review round 1 of `e24d44a` found another fake from the same commit (`a0c591c`). That is the same cause two times.

## Facts

| Fact | Source |
| --- | --- |
| `fakeGitEnv({ cwd, command })` writes a `sh` fake from a text of shell commands. 6 tests call it. | `scripts/removed-words.test.ts` lines 45, 101, 131, 197, 214, 231 and 250 at `fc0bc64` |
| `gitOverride({ cwd, script })` writes a `bash` fake. 3 tests call it. | `scripts/check-pr-body.test.ts` lines 659, 681, 699 and 738 at `fc0bc64` |
| The fakes do these actions: exit 1 or exit 2, some with a line on stderr; one stops Git with the signal `KILL`. | the same lines |
| `pnpm records:removed-words` puts an option before the Git operation (`--literal-pathspecs diff`). Neither command uses an option with a separate value before the operation (`-C`, `-c`, `--git-dir`, `--work-tree`). | `scripts/removed-words.ts` (the function `run`); a search of `scripts/removed-words.ts`, `scripts/check-pr-body.ts`, `scripts/lib/pr-body.ts` and `scripts/lib/removed-words.ts` for these options gives nothing |

## Design

1. A new file `scripts/lib/fake-git.ts` exports `fakeGitEnv({ cwd, operation, operand, action })`, which returns a `NodeJS.ProcessEnv`:
   - `operation`: the Git operation, such as `ls-tree`. The fake reads it as the first argument that does not start with `-`. Limit: an option with a separate value before the operation (such as `-C <path>`) would be read as the operation; the two commands use none (Facts).
   - `operand`: one argument that the call must contain, compared as a whole argument at any position. Each fake gives one.
   - `action`: `{ exitCode, stderr }` (`stderr` is optional), or `{ signal: "KILL" }`.
   - The fake is a `sh` file `git` in `cwd`. The returned environment puts `cwd` first on `PATH`. Each call that does not match goes to the real Git.
   - Revision 2: `fakeGitEnv` refuses two inputs with an error that names the value, before it writes the fake. A `cwd` that contains the `PATH` delimiter (`:` on Linux and macOS) splits the `PATH` entry, so the real Git runs in place of the fake. An `exitCode` that is not an integer from 1 to 255 does not reach the caller as given: the shell keeps the low 8 bits, so 256 gives 0 (the call seems to pass and Git does not run) and 257 gives 1, and -1 gives a shell error (exit 2). The action must fail the call, so the helper also refuses 0.
   - Revision 3: `fakeGitEnv` reads the real path of `cwd` (links resolved) before the delimiter check, and writes the fake and puts the folder on `PATH` by that real path. It makes the fake file executable also when a file named `git` was there before. Without this, a `cwd` given as a link followed by `..` made the helper write in another folder, and an old file that is not executable kept its mode, so the real Git ran.
2. Both test files remove their own fake helpers and import this one. Each of the 9 fakes uses it, with an `operand` from its call (a commit, an object, a file or an option). Not claimed: that one operand always tells one call from all others. In a test whose base and head are the same commit, the base call and the head call can match the same way.
3. `scripts/lib/README.md` gets one row for `fake-git.ts` (the folder index rule, `AGENTS.md` §5 rule 9; that README lists no test files).

Not changed: the code of the two commands, and the existing claims and breaks in `scripts/breaks/pr-163.json`. The list gets an `exempt` entry for each new test (step 1 of the test strategy).

## Test strategy

1. First, `scripts/lib/fake-git.test.ts`. The tests run the fake in a temporary Git repository. The build has four steps, each with its own commit. Step 1 is a stub of `fake-git.ts` that writes no fake. Step 2 is a fake that fires on each call. Step 3 is a fake that reads the operation and the `operand` by position. Step 4 is the real helper. Each of the first six tests is red at its assertion on one of the three stubs. The tests of revisions 2 and 3 are red on the helper before their guard.
   | Test | Red on |
   | --- | --- |
   | The matching call gets the exit code and the stderr line | the stub that writes no fake |
   | The matching call is stopped by the signal | the stub that writes no fake |
   | A call of the same operation with another argument reaches the real Git | the fake that fires on each call |
   | A call of another operation that contains the `operand` reaches the real Git | the fake that fires on each call |
   | An option before the operation does not stop the match | the fake that reads by position |
   | An extra option before the `operand` does not stop the match | the fake that reads by position |
   | Revision 2: a `cwd` that contains the `PATH` delimiter gives an error | the helper before the guard (red run in the PR) |
   | Revision 2: an `exitCode` of 256, -1, 0, 1.5, `NaN` or `Infinity` gives an error | the helper before the guard (red run in the PR) |
   | Revision 3: a link `cwd` whose real path contains the `PATH` delimiter gives an error | the helper before the real path (red run in the PR) |
   | Revision 3: with a file `git` in `cwd` that is not executable, the matching call still gets the fake's action | the helper before the mode change (red run in the PR) |

   The PR records each red run with its commit. Each test gets an `exempt` entry ("test first: red run in the PR"), as `docs/testing.md` asks for tests that all have a red run.
2. Then the 9 fakes move to the helper. Each test of the two files keeps its name and its expected result.
3. For each of the 9 fakes, the worker's test verifier turns the action off and records each call of the command that matches the fake. The PR description gives the calls and their count. Where the count is more than 1, it says so under `Not claimed`.

## Criteria

- FG-1: the ten tests of step 1 of the test strategy, each red on the stub or the helper that its table names, at the commit of that stub or helper.
- FG-2: `git grep -n REAL_GIT -- scripts` names only `scripts/lib/fake-git.ts` and its test, and the 9 tests (6 in `scripts/removed-words.test.ts`, 3 in `scripts/check-pr-body.test.ts`) call `fakeGitEnv` from `scripts/lib/fake-git.ts`.
- FG-3: `pnpm vitest run scripts/lib/fake-git.test.ts scripts/removed-words.test.ts scripts/check-pr-body.test.ts` passes, and `pnpm check:breaks scripts/breaks/pr-163.json` catches each existing break.
- FG-4: the step 3 records of the test strategy are in the PR description.
- FG-5: the commands of `AGENTS.md` §4 pass, except the two that keep running (`pnpm e2e:serve`, `make dev`) and the two that write files and are not checks (`pnpm --filter backend db:generate`, `db:migrate`; revision 3); `pnpm check:breaks` runs as in FG-3. CI passes on the pushed head.

## Worker and reviewers

- Worker: a new Codex session, `gpt-6.2-sol` at `high`. It is the model of task T3, which wrote these tests. The session of T3 is near its context limit, so a new session takes over. Its team: one test verifier and one reviewer subagent. Branch `records-after-161-words`: it first merges `records-after-161`, which holds this plan. One checkpoint.
- Outside reviewers: two new sessions, read-only. One is Claude Opus 5.5 at `high`, with the `reviewer` role. The other is GPT-6.2 Astra at `high`. Round 1 reads the commits of this redesign. Round 2, by the same two, reads the fixes of round 1. The source: `AGENTS.md` §9 (the commits of a redesign get their own review rounds) and #163 page Q12 A.
- Codex account: 6.0% of the 7-day window used (data of 2026-12-02 16:06 UTC); it resets on 2026-12-09.

## Order

After the owner approves this plan, the worker builds it. Then two reviews start at the same time, on the head that holds the build. The new pair does round 1 of this redesign. The round 1 reviewers of #163 do its round 2. Its scope is item 4 of the Review section of [records-after-161-redesign.md](records-after-161-redesign.md): the round 1 fixes, the description changes, and the whole diff for P1 and P2. Then the new pair does round 2 of this redesign.
