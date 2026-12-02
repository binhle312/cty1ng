# Fix the cross-spawn advisory in PR #162

Brief: the owner, 2026-12-01: "there 1 thing we need to fix in the same PR", with the output of `pnpm audit`: critical, cross-spawn >=7.0.0 <7.1.0 (GHSA-ghv9-86vm-4v8m, "Command injection on Windows when spawning batch files"), patched in >=7.1.0. Then: "This is major issue. We need more eyes on this."
Checkpoint: plan (a supply-chain change, `security.md` §2.11, and an exception to `testing.md` §4)
Approval: owner, 2026-12-01, revision 1: "OK let do that" (after two consultant rounds, two plan review rounds and a narrow check of this revision, in which both plan reviewers agreed): the fix goes into PR #162, as an exception to `testing.md` §4, which gives a red `audit` to a separate PR; a Codex worker builds it, and it may reach the npm registry to install, update, audit and read package metadata (`npm view`); after its commit, two new reviewer sessions (Opus 5.5 and GPT-6.2 Astra, high) review the new commits and the description, and the advisor rules on each finding that they disagree on and on each P1 or P2 rating, with its ruling sent to the owner with both reports; when the owner asks for the merge, the lead runs `audit` again on the final head.

## Problem
`pnpm audit --audit-level high` fails on cross-spawn 7.0.6. `@hey-api/shared` 0.5.0, its newest stable version, pins cross-spawn 7.0.6 exactly; eslint 10.14.0 asks for `^7.0.6`. Version 7.1.0 fixes GHSA-ghv9-86vm-4v8m. Version 7.1.1 fixes a high injection that 7.1.0 still has (GHSA-w3gc-668g-rf8f; GitHub's advisory database does not list it yet). Version 7.1.2 fixes batch files found through `PATH`, which 7.1.0 broke. Version 8.0.0 is a major version, so it is not used.

## Design
1. `pnpm-workspace.yaml`, under `overrides:`, after the js-yaml rule:
   ```yaml
     # @hey-api/shared 0.5.0 pins cross-spawn 7.0.6 (GHSA-ghv9-86vm-4v8m, critical: command injection on
     # Windows when it spawns batch files). 7.1.2 fixes it; 7.1.1 closed a gap in the 7.1.0 fix. When
     # @hey-api/shared changes, keep each cross-spawn at 7.1.2 or later: update or remove this rule (#162).
     "@hey-api/shared@0.5.0>cross-spawn": 7.1.2
   ```
2. Run `pnpm install`, then `pnpm update cross-spawn --recursive --depth Infinity`, which moves the copy of eslint inside its own range. Do not run `pnpm approve`.

Not claimed: the behaviour on Windows. No Windows machine runs the tools here. On Linux, both branches of `parse` skip the changed helper calls (from reading `lib/parse.js` of 7.1.2 and its diff from 7.0.6: with `shell: true`, `parse` skips `parseNonShell`; otherwise `parseNonShell` returns at once when the platform is not Windows. Each call of the changed files `resolveCommand`, `readShebang` and `escape` comes after that return, and `index.js` and `lib/enoent.js` do not change).

## Criteria
1. `pnpm audit --audit-level high` exits 0. Base: exit 1.
2. `grep -c -E 'cross-spawn(@|: )7\.0' pnpm-lock.yaml` prints 0 (base 4; grep exits 1 when it finds nothing, so read the count). After `pnpm install --frozen-lockfile`, `pnpm why cross-spawn` shows one version, 7.1.2, under both `@hey-api/shared` 0.5.0 and eslint 10.14.0.
3. The lockfile integrity of cross-spawn@7.1.2 is `sha512-8BPK2r+sKWC8sDinRwLwrFMq2lXTBBwzYYEB9LiCznfMurOi4FOvQflq3XOLGG+HPdMSVpe+k/s96+AtDEOgPg==`, the value of `npm view cross-spawn@7.1.2 dist.integrity`.
4. `git diff --numstat` of the worker commit against its parent gives `4 0 pnpm-workspace.yaml` and `6 5 pnpm-lock.yaml`, plus one added lockfile line for each allowed `deprecated:` line. The lockfile lines are only the override line, cross-spawn lines and allowed `deprecated:` lines. A `deprecated:` line is allowed when it equals `npm view <package>@<version> deprecated`. If the diff differs in any other way (for example, a cross-spawn 7.1.3 published before the build gives eslint another version), the worker stops and reports, and the lead asks the owner.
5. `allowBuilds` in `pnpm-workspace.yaml` does not change. `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` and `pnpm check:bundle` pass. On the clean worker commit, `git status --porcelain --untracked-files=all` is empty, `pnpm gen:api` exits 0, and the same status is empty after it.
6. CI of the worker's pushed commit: each check passes, `audit` included. If a job fails, the worker may rerun that job one time and records the run id and both attempt numbers; a second failure stops the worker. CI also covers what criterion 5 does not run: `e2e`, `check:events`, `db:check`, `check:index`, `check:status`, `records:counts`, `check:breaks static` and CodeQL.
7. `git diff --name-only` of the worker commit against its parent prints exactly `pnpm-lock.yaml` and `pnpm-workspace.yaml`.

## Worker and reviewers
A Codex worker (`gpt-6.2-sol` at high) builds it, with its own test verifier and reviewer, and pushes one commit with no force. After that commit, two new reviewer sessions (Opus 5.5 and GPT-6.2 Astra, high) review the new commits and the PR description. Each one downloads the archive from the registry itself (the `dist.tarball` URL of `npm view cross-spawn@7.1.2`), checks that the sha512 of those bytes equals the lockfile integrity of criterion 3, and checks that each file of that same archive equals its file at commit `9bfd202a902078177b7e80d5eed4514ee6efc2d0` (the v7.1.2 tag). Each report gives its own result. Then the review ends as the owner decided for #162: see [decision-words.md](decision-words.md), table "Owner decisions (2026-12-01, after review round 4)", row "When the review of #162 ends".
