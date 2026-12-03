# A short docs/status.md

Brief: the owner's answer of 2026-11-28 ("agree") to the lead agent's option A: keep one short
status page, move the follow-ups out, drop the Done log, and change `check:status`. The cause:
`docs/status.md` grows with each PR, an agent that reads it whole spends many tokens, and each PR
edits it.
Checkpoint: plan (a change of `AGENTS.md` §9 and of a CI check that the owner approved: `AGENTS.md`
§7)
Approval: owner, 2026-11-28, revision 1: "Approve" (after the full plan was shown). The owner's
decisions in it (section "Owner decisions"): the follow-ups move to `docs/follow-ups.md` (Q1 A);
the Done log and its CI check go (Q2 A); a size check with a word limit of 2,000 (Q3 A); D66 changes
only its link to `../follow-ups.md` (Q4 A). Build after #160 merges.
Approval: owner, 2026-11-29, revision 2: "let go with what Advisor recommended", the owner's answers
to 8 build questions after the lead agent's plan review and two consultants (section "Owner
decisions (2026-11-29)"). Design items 1, 3 and 5 to 7, the test strategy and "Not in scope" change.
Approval: owner, 2026-11-29, revision 3: "1A, 2 Yes, 3 Yes, 4 Yes, 5 D1", the owner's answers to 5
questions after the outside review of the build found rule texts that lost parts (section "Owner
decisions (2026-11-29, rule texts)"). Design item 9 is new; "Not in scope" changes for line 4 of
`docs/delivery-quality.md`.
Revision 4 (2026-11-30): the owner's answers "1A. 2A." to two questions after a talk about the
future of `docs/status.md` with two consultants and the advisor (section "Owner decisions
(2026-11-30, same cause)"). Design item 10 is new.
Approval: owner, 2026-11-30, revision 4: "Ok" (after the plan was shown with design item 10 in full).
Revisions 5 and 6 (2026-11-30): design item 11 has its own file
([status-slim-record-rows.md](status-slim-record-rows.md)); its approvals ("D", then "links only") are there.
Approval: owner, 2026-11-30, after revision 4 (no design revision; recorded 2026-12-01, after the merge): 1a and
1b, questions 4 to 6, and questions A and B ("A yes, B enough"). See the sections of 2026-11-30 below.
Approval: owner, 2026-12-01, after revision 4 (no design revision; recorded 2026-12-01, after the merge): "Let
follow the agreed answers." and "let follow advisor recommendation" (section "Owner decisions (2026-11-30 and 2026-12-01, recorded after the merge)").

## Facts (measured at `8d88297`, 2026-11-28)

Correction (revision 4): the whole-file count (9,019) is at `d9923a9`, the merge of #160.
`8d88297` has 9,163 words. The section counts were not measured again.

| Part of `docs/status.md` | Words | Grows? |
| --- | --- | --- |
| Whole file | 9,019 (303 lines) | yes |
| Now | 315 | no: it is replaced |
| Next | 2,946, mostly the story of finished items | yes |
| Waiting on the owner | 844 | slowly |
| Follow-ups | 2,816 (55 rows) | yes |
| Slices | 589 (one row for each milestone) | slowly |
| Done | 1,399 (one row for each merged PR) | yes, always: `check:status` makes CI ask for a row |

- 526 commits changed the file since 2026-10-21.
- The ledger archive has many review findings on stale or missing status lines (for example DQ-207,
  DQ-269, DQ-299, DQ-565, DQ-633, DQ-683).
- `docs/delivery-quality.md` uses `Slices` as its slice register.
- No GitHub issue found (`gh issue list --state all`: 0), and a Codex worker runs with no network,
  so it cannot read an issue.
- `check:status` does two things: each merged PR has a Done row (#131, DQ-571; the owner's
  decision of 2026-11-18 that a CI check fails when a merged PR has no Done row, q2 Q2 A), and
  no typed measure (`one-home-status-check.md`). The Done check stopped one failure:
  a hand-written Done row that is wrong or missing (DQ-207, DQ-212, DQ-565). #131 looked at "no
  Done rows; `git log` holds the merges" (its option D). It did not take it, only because it
  changed the owner's Done table rule of 2026-11-10. With no Done rows, that failure cannot occur:
  `git log` and GitHub are the one home of a merge.
- A rough short file (the open Next items, the Waiting rows and Slices as they are, a short Now):
  1,652 words. Waiting on the owner (844) and Slices (589) are most of it.
- D66, an accepted decision, points at `status.md` two times. Its row in Waiting on the owner
  stays. "The gap 'tool results inside one run' in `../status.md`" is a Follow-ups row, which moves.
- `docs/workflows/merge-bar.md` links to "status.md#next, item 2", a list of finished PRs.
- `check:breaks static` runs only the PR's own break list. So the break lists of #131 and #148,
  which name the Done code, do not run again. They stay as records.

## Design

1. **`docs/follow-ups.md`** (new): the Follow-ups table, moved with no change to its rows, except
   two (2026-11-29). The row on the hint of the Done check does not move: this PR removes that code.
   The row that links "\[Next\](#next), item 3" links `[Next](status.md#next)`, with no item number.
   Its top text: "Each row records a reported gap and its target. The agent that finds a gap adds
   the row in the PR at hand. The slice plan that is the target takes the row in, and the row goes
   when its work merges." The owner's rule of 2026-11-10 stays under it: a P3 that has a DQ id is
   not in this table. (Q1)
2. **`docs/status.md`** keeps four parts, each with open items only:
   - Now: the current work, in a few lines, with links.
   - Next: one line for each open item, with a link to its plan, brief or PR. The story of finished
     items goes; Git and the PRs keep it.
   - Waiting on the owner: the open rows only.
   - Slices: no change (the slice register).
   - The Done part goes; the merged PRs are in `git log` and on GitHub. (Q2)
3. **`check:status`**:
   - The Done row check goes, with `scripts/lib/check-status-git.ts`, the `--history` option and
     the CI step's history input.
   - The typed measure check stays, and it also reads `docs/follow-ups.md`. Each message names
     the file and the line (2026-11-29).
   - New: `docs/status.md` fails above a word limit, so that it cannot grow again. The limit is
     an environment variable, with its default next to the rule in `docs/testing.md` §4. (Q3) The
     code has the same default, and a test fails when the two differ (2026-11-29).
   - The break lists of #131 and #148 do not change.
4. **`AGENTS.md` §9**: the line on `docs/status.md` changes. Update it when the PR changes the
   current work, the next work or what waits on the owner. Put a new follow-up in
   `docs/follow-ups.md`.
5. **The texts that name the Done log, the follow-ups or "Next, item 2" of `docs/status.md`.** The
   search: `git grep -E "status\.md|doneRows|mergedPrs|check-status-git|Done row"`. The texts: `README.md`,
   `docs/README.md`, `docs/development-plan.md`, `docs/testing.md` §4 (also the `audit` rule that
   adds a Follow-ups row), `docs/workflows/pull-request.md` (steps 6 and 7, "One home"),
   `docs/workflows/merge-bar.md`, `docs/workflows/review.md`, `docs/delivery-quality.md` (top),
   `scripts/README.md`, `scripts/lib/README.md`, `scripts/check-status.ts`,
   `scripts/lib/check-status.ts`, `.github/workflows/ci.yml`. Not changed: the archives, the old
   plans and the break lists (records). D66 gets only the link-only change to `../follow-ups.md` (Q4).
   Also (2026-11-29): `docs/frontend-conventions.md` and `docs/tasks/M3-chat-one-bot.md`, which
   name a follow-up row; `merge-bar.md` links to the "Owner decisions" of the 2026-11-05 audit in
   place of "status.md#next, item 2"; the audit line on the P3 scope changes only its link to
   `../follow-ups.md`. These texts stay, because they are true as they are:
   `docs/tasks/M1c-backend-maintenance.md`, the row of `p3-check-status.md` in
   `docs/plans/README.md`, and two lines of the ledger text of `docs/delivery-quality.md`.
6. **DQ-578** (2026-11-29): the owner's rule "`check:status` refuses a "Needed by" cell that names
   the merge of the same PR" is not built here. Its home moves to the next PR after #161 that
   changes `check:status`. This PR edits the DQ-578 row to say that, and makes the row 600 bytes
   or less.
7. **The review fixes of this PR** (2026-11-29) go in the table "Defect and review fixes" of the PR
   description, each with its "Same cause?" answer and its search. This PR has no milestone, so it
   adds no ledger row.
8. Guide: not changed. The owner gets no new page, command or choice in the app.
9. **The rule texts** (owner, 2026-11-29, revision 3). These passages use these words exactly
   (line wraps at about 100 characters are free). Each other sentence of the files stays as at
   `3bfb79b`, except the changes of items 1 to 8.
   - `docs/workflows/pull-request.md`, "One home": "A `docs/status.md` line of a PR has its state
     and its link. It has no list of files, no count and no claim that a test or a row owns.
     `pnpm check:status` fails on a typed measure in `docs/status.md` or `docs/follow-ups.md`, and
     on a `docs/status.md` above its word limit (\[testing.md §4\](../testing.md#4-ci-gates))."
   - `pull-request.md`, step 6: "Run `gh pr list --state all`. Correct the state of each PR that
     `docs/status.md` or the active audit file names. A PR cannot record its own merge, so the next
     push corrects it. CI runs `pnpm check:status` (\[testing.md §4\](../testing.md#4-ci-gates))."
     The sentence "For a PR that is ready and has no record turn, …" stays.
   - `pull-request.md`, the ready check: "Before you say that a PR is ready: the description has no
     state line that is older than the head, and `docs/status.md` is updated as
     \[AGENTS.md §9\](../../AGENTS.md#9-definition-of-done-every-pr) asks."
   - `docs/workflows/merge-bar.md`, after round 1: "… ask for: the rows of this PR in the ledger,
     its updates of `docs/status.md` (`AGENTS.md` §9) and `docs/follow-ups.md`, and the state of
     other PRs (\[step 6\](pull-request.md#before-each-push-check-the-records))." The sentence
     "Limits: a merge record has only the state, the date and the link of the PR. The record of an
     owner answer is new work and goes into the next PR." comes back as at `3bfb79b`.
   - `docs/workflows/review.md`, item 7: "Report new copies. The row of the planned copy check in
     docs/follow-ups.md covers the copies found on 2026-11-24."
   - `README.md`: "> Status: see \[docs/status.md\](docs/status.md) for the current step and what is
     left. Find merged PRs in `git log` and on \[GitHub\](…)." (the same GitHub link as now).
   - `docs/delivery-quality.md`, line 4: "\[status.md\](status.md) owns milestone state, next work,
     and open owner actions."

10. **Owner items keep a home after the merge** (owner, 2026-11-30, revision 4, decision 1A). This is
    the `AGENTS.md` §9 redesign for the cause "`docs/status.md` did not name an item that waits on
    the owner" (DQ-864; the #161 fixes `0215971` and `74785b5`).
    - `docs/workflows/pull-request.md`, the ready check: a new paragraph after the words of item 9,
      with these words exactly: "Each open owner item under `Needs human review` has a row in "Waiting on the owner" with a link to the item, or the owner has answered it. An open owner item is a question that the owner has not answered, or an approval that the owner has not given. This row is not the status line of a PR that "One home" describes: it gives no PR state, so the merge does not make it stale."
    - `docs/status.md`: the two Next bullets "Review the plans …" and "Review open items in
      **Needs human review** …" become rows of "Waiting on the owner": one row for each PR (#128,
      #131, #133, #134, #137, #161), with a link to its `Needs human review` section (for #128: its
      plan), and no PR state. Revision 6: the row has only links to the sources
      ([status-slim-record-rows.md](status-slim-record-rows.md)). An item gets no row only when a
      record in `docs/` (a plan, the ledger or a decision) holds the owner's answer, and the PR
      description names that record. With no such record, the row stays. The plans with "owner review pending" get one row with the link to the plans list.
    - `docs/follow-ups.md`: one new row for decision 2A: count how many of the next five PRs after #161
      edit Now or Next of `docs/status.md`; then the owner decides if Now and Next go.
    - The lead agent makes this change itself: 4 new lines in `pull-request.md`, and no changed line;
      the other files are records.

## Test strategy

- `scripts/check-status.test.ts`: the Done row tests go with the code. The typed measure tests stay.
- New tests, red first:
  - a file over the limit fails, and the message names the limit and the count;
  - a file at the limit passes; it also has a break in `scripts/breaks/pr-161.json` (`>`
    changed to `>=`). Not claimed: a red run for its own case before the code. Breaks S1 and S5 are the proof of this test and of "limits only the status file" (owner, 2026-11-30, question 4);
  - the limit comes from the environment variable, and the default applies with no variable;
  - a value that is not a positive whole number fails the check;
  - the default in `docs/testing.md` §4 and the default in the code are the same;
  - the typed measure check names `docs/follow-ups.md` and its line.
- `pnpm check:status` passes on the new `docs/status.md`; the new file is under the default limit.
- `pnpm lint`, `typecheck`, `test`, `check:index`; CI on the pushed head.
- Revision 4 (design item 10), no code: the rule needs a judgment (is an item open?), so no script
  checks it. **Not claimed:** an automated check.
  - Before, at `23c829f`: a table of each open owner item in the `Needs human review` section of #128,
    #131, #133, #134, #137 and #161 (`gh pr view <n> --json body`), with its Waiting row or "none".
    The result before: the items have no Waiting row (they are in Next).
  - After, at the new head: the same table, and each item has a Waiting row or a record of the
    owner's answer. The PR description holds both tables.
  - The two outside reviewers make the table again on their own and compare.
  - **Not claimed:** that the rule catches a missed item in a later PR. The tables show only that
    the rows exist at the new head.
  - `pnpm check:status` (word limit), `check:index`, `lint`; CI on the pushed head.

## Not in scope

- The content of `docs/delivery-quality.md` and its archive, except the DQ-578 row (design 6) and line 4 (design 9).
  Step 7 of `docs/workflows/pull-request.md` finds 18 ledger rows above 600 bytes, all older than
  this PR. This PR has an exception for them (owner, 2026-11-29); its description lists them under
  Follow-ups. Each row that this PR adds or edits is 600 bytes or less.
- Any rule of the `leader` skill.

## Order

PR #160 adds the Done row of #159. Until #160 merges, `check:status` fails on each branch from
`main`. #160 merges first; this PR starts from `main` after it.

## Owner decisions (2026-11-28)

| Question | Answer |
| --- | --- |
| Q1. The home of the follow-ups (no GitHub issue exists; Codex workers have no network) | A: `docs/follow-ups.md` |
| Q2. The Done log; this reverses the Done table rule of 2026-11-10 and the check of #131 | A: remove it and its CI check |
| Q3. A size check | A: a word limit, default 2,000 words |
| Q4. D66's pointer to the follow-up "tool results inside one run" | A: a link-only change in D66 to `../follow-ups.md`; the decision text does not change |

## Owner decisions (2026-11-29)

The labels are the numbers of the build questions of 2026-11-29, not Q1 to Q4 above.

| Build question | Answer |
| --- | --- |
| 1. Changes to the build steps | Accept: the row on the hint of the Done check does not move; the "Next, item 3" row gets a link fix; the typed measure check also reads `docs/follow-ups.md`; and 6 details of the review (A) |
| 2. Where the DQ-578 check is built | In the next PR after #161 that changes `check:status` (B) |
| 3. Where the review fixes of #161 go | A table in the PR description (A) |
| 4. The audit line on the P3 scope | Change only its link to `../follow-ups.md` (B) |
| 5. Where the default of the word limit lives | In `docs/testing.md` §4 and in the code, with a test that keeps them the same (A) |
| 6. The red run of "a file at the limit passes" | Record its red run before the code, and a break (B) |
| 7. The top text of `docs/follow-ups.md` | "Each row records a reported gap and its target." (B) |
| 8. The 18 old ledger rows above 600 bytes | An exception for this PR; the description lists them (A) |

## Owner decisions (2026-11-29, rule texts)

The outside review of the build found that new words of some rule texts dropped parts that this plan
does not remove. Same cause as DQ-420 (#118) and #150: new words for a rule drop a part. The labels
are the numbers of these 5 questions.

| Question | Answer |
| --- | --- |
| 1. How this PR fixes the dropped parts | Use the exact words of design item 9. A script shows that the diff holds only these words; a new read-only Astra session lists the old duties from the two versions before it reads the table; the two outside reviewers read the final head (A) |
| 2. Does a PR correct the state of other PRs in `docs/status.md`, and not only in the audit file? | Yes |
| 3. Keep "A PR cannot record its own merge, so the next push corrects it", without the date 2026-11-10 | Yes |
| 4. Change line 4 of `docs/delivery-quality.md` from "owner decisions" to "open owner actions" | Yes |
| 5. What prevents this cause next time | A brief or a plan that changes a rule text gives the exact new words, and the owner approves them. It is built in its own PR after #161, in the leader skill and the planning workflow; this PR adds its row to `docs/follow-ups.md` (D1) |

## Owner decisions (2026-11-30, same cause)

After the build, the owner asked if `docs/status.md` is still needed. Two consultants (Opus 5.5,
GPT-6.2 Astra) and the advisor read the options (`tmp/leader/consultants3/`, not in Git). The
labels are the numbers of these 2 questions.

| Question | Answer |
| --- | --- |
| 1. The `AGENTS.md` §9 redesign for the same cause (status did not name an item that waits on the owner) | Build one rule in the ready check of `pull-request.md` inside #161: each open owner item has a Waiting row with a link, or the owner answered it; move the Next pointers of the open items into Waiting rows (1A; design item 10) |
| 2. Remove Now and Next from `docs/status.md` | Not now. Count how many of the next five PRs edit Now or Next under the new rule, then decide (2A; a row in `docs/follow-ups.md`) |

## Owner decisions (2026-11-30, words of the ready-check rule)

After the review of design item 10, two consultants (Opus 5.5, GPT-6.2 Astra) and the advisor read
the open points (`tmp/leader/consultants4/`, not in Git). The labels are the numbers of the lead
agent's report.

| Question | Answer |
| --- | --- |
| 1a. Does the owner's merge of a PR approve the items under `Needs human review` of that PR? | No: "No, merge approve doesn't mean I approve the items under "Needs human review" of the PR". A Waiting row of an approval stays after the merge until a record holds the approval, so the merge does not make it stale (1a No) |
| 1b. Change the words of design item 10, so that an answer in chat with no record does not remove a row? | Not now: "Let keep them for now". The words stay. The gap has a row in `docs/follow-ups.md` (1b keep) |
| 2. Where is the `AGENTS.md` §9 redesign for record rows that drop a part of their source built? | In #161: "in #161" (2 B, the §9 default). Its plan and test strategy are in `status-slim-record-rows.md` (revision 5 "D", revision 6 "links only") |

## Owner decisions (2026-11-30, questions 4 to 6 of the PR)

Two consultants (Opus 5.5, GPT-6.2 Astra) and the advisor read the questions
(`tmp/leader/consultants6/`, not in Git). The owner's answer to all four: "Alright let do it like that (advisor suggestions)".

| Question | Answer |
| --- | --- |
| 4. Accept breaks S1 and S5 as the proof for two tests that could not be red for their own case before the code? | Yes. The two CLI tests of review fixes need no answer: `docs/testing.md` §5 makes breaks their proof |
| 5 (a). The cause "a CLI path with no CLI test" came back in this PR (`d984c0d`, `91f742a`): redesign in #161? | No: a row in `docs/follow-ups.md` for a scripted check per changed CLI path (DQ-381 proposes one per file), in its own PR, next after #161 (owner's exception to `AGENTS.md` §9). On 2026-12-01 the owner put a records PR first (section "Owner decisions (2026-11-30 and 2026-12-01, recorded after the merge)") |
| 5 (b). Quoted Markdown in this plan renders as broken links (the cause of R5-8): fix? | Yes, in #161: the quoted links are literal text. The rule "a plan quotes Markdown as literal text" goes into the existing row of decision D1 in `docs/follow-ups.md` |
| 6. `spawnSync` with no time limit in the new CLI test helper (the cause of DQ-268): fix in #161? | No: one row in `docs/follow-ups.md` for all such calls (9 in 7 test files under `scripts/`, 3 in 2 test files under `backend/`) (a shared helper with a time limit, or a lint rule), the owner's exception to `AGENTS.md` §9 |

## Owner decisions (2026-11-30 and 2026-12-01, recorded after the merge)

The owner's answers after the last complete review of #161, and after its merge. The owner's own words
here are only the quoted sentences "A yes, B enough", "Let follow the agreed answers." and "let follow
advisor recommendation". The other text, also the rule words quoted in Q1, is the lead agent's text from
the consultants, which the owner accepted with those sentences.

Questions A and B (2026-11-30, after the complete review of the PR; two consultants and the advisor read
them): "A yes, B enough".

- The reviews of #161 end with one commit that only adds rows to `docs/follow-ups.md`, and one narrow
  check of that commit and of the PR description, not a new complete review. This makes the Review
  criterion of [status-slim-record-rows.md](status-slim-record-rows.md) smaller (its revision 7). (Question A: "A yes")
- For the false passes of the check script of design item 11, the smaller claim of the PR is enough.
  #161 adds no new rule for them. (Question B: "B enough")

The agreed answers to the open points of #161 (2026-12-01): "Let follow the agreed answers."

| Question | Agreed answer |
| --- | --- |
| When does a status line need a date? | No status line needs a date. The PR of decision D1 changes the "Limits" words of `docs/workflows/merge-bar.md` to: "Limits: a merge record has only the state and the link of the PR." (Q1) |
| DQ-864 and DQ-873 name status lines that #161 removes | Both close as `fixed`, with evidence that a review checks, in the next PR that edits ledger rows (Q2) |
| Four rows of `docs/follow-ups.md` copy ledger rows (DQ-443, DQ-427, DQ-428, DQ-429) | They go, and the row whose target is #133 goes too, in the next PR that edits `docs/follow-ups.md` (Q3) |
| The one home of the PR form | `.github/pull_request_template.md` is the one home of the PR form, and `docs/workflows/pull-request.md` links to it (Q4) |
| Note F6-3: the ready-check rule and the 7 rows of "Waiting on the owner" do not match | The rule changes to match the rows. The owner approves the words in the PR that changes that rule (Q5) |
| The row of decision 2A in `docs/follow-ups.md` is a planned count | Keep the row. Decision 2A is in this plan; the decision after the fifth PR goes in the plan of the PR that acts (R4-6) |
| Does #161 count in the trial of the prevention action on build facts in plans? | No, on the present record (Q6) |
| Two rows of `docs/follow-ups.md` have words known to be wrong | Keep them; they change with Q3 (Q7) |
| The #131 question on rebase merges | It is moot for checks, because the Done check is gone. The #131 row of "Waiting on the owner" stays for its other items (Q8) |

The owner's sentence "let follow advisor recommendation" (2026-12-01) has three items:

1. A records PR comes first, before the CLI check PR of question 5 (a)
   ([records-after-161.md](records-after-161.md)).
2. The trial ends. Its state and its end are in its row of the
   [prevention actions](../delivery-quality.md#prevention-actions).
3. The worktree of #161 stays until the records PR merges.

## Review

The advisor reads the plan. The built PR gets the two outside reviewers (Opus and Astra).
Revision 4: the commits of design item 10 get their own review rounds by the two outside reviewers,
as new work (`docs/workflows/merge-bar.md`).

## Risks

- A reader who looked in `docs/status.md` for the merged work now uses `git log` or the merged PR
  list. `README.md` says where.
- A limit that is too low makes a PR fail for one long line; the owner can raise it in one place.
