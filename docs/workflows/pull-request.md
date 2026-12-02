# Write a PR description

The template is [`.github/pull_request_template.md`](../../.github/pull_request_template.md). GitHub
puts it into each new PR, and it is the one home of the sections and their order (DQ-753, by the
rule [one home for each fact](#one-home-for-each-fact); approved by the owner, 2026-12-01). This file holds the
rules for what goes into them. Who writes it: the lead agent.
Before a protected action, check [AGENTS.md §7](../../AGENTS.md#7-what-needs-the-humans-approval-stop-and-ask-or-flag-it-clearly-in-the-pr).

## Examples of filled rows

The template has empty rows. These rows show the level of detail:

| Section | Example row |
| --- | --- |
| Acceptance criteria | `UI-2.4` → `e2e/header-drag.spec.ts` "drop adds bot": expects the bot chip in the header after the drop; + screenshot |
| Acceptance criteria | `conversation-rules §1 table` → `decide-runs.rules.test.ts` "human message: …" rows: one row per table line |
| Acceptance criteria, a claim with no test | "Each default has one home" → the search script in the description and its output on `abc1234`; the 21 places that it printed now point to the home. **Not claimed:** that no copy stays |
| Edge cases | "The same action twice" → `bots.spec` "a second Clone …"; "Keyboard only" → "Does not apply: this PR adds no control" |
| Differences from the plan | Test strategy T1 became two tests in `purge-due.test.ts`. Reason: one claim per test name |
| Needs human review | Migration `0003_skill_versions` (new tables, no data change) |
| Docs updated | `docs/domain-model.md` §3 (added changelog column) |
| Defect and review fixes | `DQ-a` → "A late Profile answer brings back an old pin"; `DQ-b` → "A late dialog answer brings back an old pin" (the row names DQ-a and the owner's decision) |

## A claim fits its proof

A claim with "all", "each", "every", "no" or "none" needs a check that covers each item. A test,
a lint rule or a script over a closed list is such a check. A search or a reading shows what it
found; it does not show that nothing else is there. With such a proof, say what you did and what
the proof shows, and add `Not claimed: …` (owner, 2026-11-11;
[lesson](../lessons-learned/claim-bigger-than-its-proof.md)). The reviewer tests these claims
first ([review guide §3](../review-guide.md#3-verify-what-the-evidence-proves)).

In a ledger row, or in the table of a PR with no milestone, "Same cause as an earlier fix?" covers earlier PRs too.
Name the search of the prevention actions
([delivery quality §7](../delivery-quality.md#7-update-and-assess)) and of the
[lessons](../lessons-learned/README.md) in the answer.

## One home for each fact

Each fact has one home, and other records link to it (decided by the builder at the owner's request, 2026-11-09, DQ-152). The PR body
states no state, count or result that a file or a tool owns:

- The state, the fix commit and the test of an issue, and the state of a prevention action, live
  only in its row of `docs/delivery-quality.md`. The PR body names the id in its `Records` section
  and in the `Defect and review fixes` table; it does not repeat them (owner, 2026-11-18, q4 Q3 A). A PR with no milestone adds no ledger row for a review fix: its `Defect and review fixes` table holds the fix commit (or `description`) and the "Same cause" answer of each review fix, and no state other than `Not fixed here` (owner, 2026-12-01, Q2a A; the table form: the plan OK of 2026-12-01).
- The result of a review round lives only in its row of the round log.
- The counts of the Audit row and of each `Ledger` row of the register: `pnpm records:counts --write`
  writes them from the rows, and CI checks them. Nobody types them, in the ledger or in the body.
- The "Same cause as an earlier fix?" answer and its search live in the "Fix and verification" cell of the ledger row for a PR in a milestone or an audit, and in the third column of the `Defect and review fixes` table for a PR with no milestone (`AGENTS.md` §9). For a PR in a milestone or an audit, that section names the rows. The form (owner, 2026-11-19, morning Q4 A):
  `Same cause: no (search: `<pattern>`: <hits>)` or
  `Same cause: yes (search: `<pattern>`: <hits>; §9: <step>)`.
  - Each `Same cause:` in the cell starts an answer, except a `Same cause:` in the search pattern of
    an answer. A search pattern holds no backtick. So the text before the first answer, the hits, the
    §9 step and other text in the cell do not hold the words `Same cause:`.
  - The pattern is one `grep -E` pattern; write `\|` for `|` in the table. It stands for
    `grep -n -i -E '<pattern>' docs/delivery-quality.md docs/delivery-quality-archive.md docs/lessons-learned/*.md`:
    the ledger, its §7 prevention actions and the lessons. It has no backtick, no backslash
    before a letter or a digit (`\d`, `\w`, `\b`, `\<`), no `[[`, no `(?`, and none of `+?`, `*?`, `??`, `{,`, `[:` and `[^]`: grep and the script read each of these in two ways. Not claimed: that grep and the script read each other pattern in one way.
  - The hits name the ids that the answer rests on (or `none`), with no `;`, `(` or `)`: the hits end at the first `;` or `)` after the pattern. Each cited id
    is in a line that the pattern finds, other than the row itself.
  - The §9 step of a yes is `owner, <YYYY-MM-DD>, <page> Q<n> <option>` (the owner's decision; the date is a real date: owner, 2026-11-19, #135 page Q3 A; the page has no comma, semicolon or parenthesis, a lowercase letter may follow the number, as in `Q1a`, the option is one capital letter, and a real date is a calendar date: owner, 2026-12-01),
    `proposal DQ-<n>` (the row of the redesign proposal; the row itself only when its fix cell starts with "Proposal:"; owner, 2026-11-19, #135 page Q6 A) or
    `fixed answer (AGENTS.md §9, owner 2026-11-11)` (a claim bigger than its proof).
  - `pnpm records:counts` checks each row from DQ-853 on that is not `withdrawn`, and the form of
    DQ-751 to DQ-777. It does not check the choice of the words (the reviewer does), that `none`
    or a no is true, or that a decision named in a step exists.
  - `pnpm check:pr-body` checks, in CI, the table of the description: for a PR in a milestone or an audit, that each cited id is a ledger row; for a PR with no milestone, each answer as above. It also checks a gate line, if there is one, and that the description names, in a line that starts with "Homes:", each ledger row, open or partial at the base or at the head, whose home is "the next PR that changes" a file of the PR. It does not check the choice of the words, the truth of the text, a missing section, or that the gates ran.
- A `docs/status.md` line of a PR has its state and its link. It has no list of files, no count
  and no claim that a test or a row owns. `pnpm check:status` fails on a typed measure in
  `docs/status.md` or `docs/follow-ups.md`, and on a `docs/status.md` above its word limit
  ([testing.md §4](../testing.md#4-ci-gates)).
- The results of a script live in its output. The PR body pastes the output unchanged, with the
  commit that it names. It does not retype numbers from it. `pnpm check:breaks --report <file>`
  writes such a report.
- What a test does lives in the test. The PR body names the test or the break id.
- The plan does not repeat build facts: the red runs, the test names and counts as built, the
  proof logs and commands, and each difference from the plan
  ([plans rule 6](../plans/README.md#rules)). The PR description holds or pastes them, as the
  bullets above say; the differences go under `Differences from the plan`.

A new ledger row is short: one sentence for the finding and its cause, and a fix of a commit
plus a test or a break id. The whole row has 600 bytes or less (step 7 of the check below; owner, 2026-11-11).
The detail of a finding lives in the PR description, the test or the review record.

## Before each push: check the records

The records are the PR description and the rows that the PR adds or changes in
`docs/delivery-quality.md`, `docs/status.md` and other docs. Before each push, also after a
review fix, check them against the commit that you push (owner, 2026-11-08, DQ-125):

1. Read each claim in the records, and compare it with that commit. Each claim has its
   evidence, as [testing.md §5](../testing.md#5-evidence-in-prs) says: a run with its command
   and commit, `file:line` for a claim from the code, or "not run".
2. If a claim says that X fixes a failure, run it again without X. Write down that the run fails.
3. If a claim says that X causes a failure, run it again without X. Write down that the failure
   stops.
4. If you cannot show step 2 or 3, write that, and do not call X the fix or the cause.
5. If you correct a claim, search for its old text in all the records, and correct each copy.
6. Run `gh pr list --state all`. Correct the state of each PR that `docs/status.md` or the active
   audit file names. A PR cannot record its own merge, so the next push corrects it.
   CI runs `pnpm check:status` ([testing.md §4](../testing.md#4-ci-gates)).
   For a PR that is ready and has no record turn, the record of a later review goes into the next
   PR.
7. Measure each ledger row with an id above DQ-202. This command must print nothing:
   `LC_ALL=C awk -F'|' '/^\| DQ-/ { id = substr($2, 5) + 0; if (id > 202 && length($0) > 600) print "DQ-" id, length($0) }' docs/delivery-quality.md`.
   `LC_ALL=C` makes it count bytes, so each machine gives the same result. Make each row that it
   prints shorter, also when the PR only adds a fix to the row. A row up to DQ-202 can stay as it
   is (owner, 2026-11-10). Then run `pnpm records:removed-words --base <merge base> --head <head>`. It prints the words that each changed ledger row and plan text lost. Give its output to the reviewer (owner, 2026-11-19, #135 page Q4 A, for ledger rows; owner, 2026-12-01, Q2b A, for plan text).
8. After the merge of `origin/main`, run `pnpm records:counts --write`, and commit what it
   writes. CI runs `pnpm records:counts` and fails when a count is stale.
9. Run `wc -c < docs/delivery-quality.md`. If the result is larger than the limit in
   [§7 step 6 of the ledger](../delivery-quality.md#7-update-and-assess), write under Follow-ups
   of the PR description that a move of the closed rows is due. The move is a PR of its own.

Before you say that a PR is ready: the description has no state line that is older than the head,
and `docs/status.md` is updated as
[AGENTS.md §9](../../AGENTS.md#9-definition-of-done-every-pr) asks.

Each open owner item under `Needs human review` has a row in "Waiting on the owner" with a link to the item, or the
owner has answered it. An open owner item is a question that the owner has not answered, or an approval that the owner
has not given. This row is not the status line of a PR that "One home" describes: it gives no PR state, so the merge does not make it stale.
A row of this rule has only links to the sources that hold the items, with the heading or the file name of the source as the link text.

## After each push: the gate line

The CI checks of the head are the gate results: the description does not type them. If the description has a gate line ("Gates at `<sha>`" with the local runs that CI does not make), run those runs again on the pushed head after the push, then edit the line so that it names that head; else delete the line. The gate line is the only place of the description for local gate results: the overall results of the local runs that CI does not make, such as the full `pnpm check:breaks` (CI runs only `check:breaks:static`). The record of each break ([testing.md §5](../testing.md#5-evidence-in-prs): each tested revision and its result) keeps its own place. CI runs `pnpm check:pr-body` when a PR is opened, edited, pushed or reopened. If the PR changes a file that a ledger row, open or partial at the base or at the head, names as its home ("the next PR that changes"), the "Homes:" line of the description names that row. To run it before the push: `pnpm check:pr-body --body <file> --base <merge base> --head <sha> --pr <n>`.
