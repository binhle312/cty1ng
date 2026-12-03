## What

One paragraph.

## Why

Link to the brief and decisions.

## Acceptance criteria

| AC | Evidence |
| --- | --- |
| | |

Homes: <the ids of the ledger rows, open or partial at the base or at the head, whose home is a file of this PR, with commas between them>

Gates at `<sha>`: <only the local runs that CI does not make, each with its result; else delete this line>

A claim with "all" or "no" needs a check that covers each item. With a search or a reading as proof,
say what the proof shows and add `Not claimed: …` (`docs/workflows/pull-request.md`).

## Edge cases (one table for each changed screen, `testing.md` §3)

| Case | Test, or why the row does not apply |
| --- | --- |
| | |

## Differences from the plan

- Each difference between the approved plan and the build, with the reason (or "none")

## Needs human review

- (or "none")

## Docs updated

- (or "none")

## Folder indexes

- README.md tables updated for every added, removed, renamed or repurposed file, and the
  descriptions still match what the files do (or "no file changes")

## Records

Ledger rows DQ-… to DQ-…, the round rows of this PR in §6 and its register row, in
`docs/delivery-quality.md`. `pnpm records:counts` passes (CI). For a PR in a milestone or an audit, this description holds no state, count, fix commit or round result: the rows hold them. A PR with no milestone adds no ledger row for a review fix: its table below holds the fix commit and the answer of each review fix.

## Defect and review fixes (when a review found something)

For a PR in a milestone or an audit: list the ledger row of each defect that this PR repairs and of each review fix, in the table `| Row | Finding |`. The row holds the general rule, the fix, the test, and `Same cause: yes|no (search: `<pattern>`: <hits>)` (with yes, `; §9: <step>` comes before the last `)`). For a PR with no milestone: the table `| Commit | Finding | Same cause as an earlier fix? |`, with the fix commit or `description`, and the answer in that form, or `Not fixed here` and its follow-ups row or DQ row. The search covers earlier PRs: the prevention actions of `docs/delivery-quality.md` §7 and the lessons ([bug fix, step 2](https://github.com/binhle312/cty1ng/blob/main/docs/workflows/bug-fix.md); `AGENTS.md` §9). `pnpm check:pr-body` checks the table (CI).

| Commit | Finding | Same cause as an earlier fix? |
| --- | --- | --- |
| | | |

## Follow-ups (not done here)

- ...
