# Waiting rows quote their source (design item 11 of status-slim)

Brief: the owner's answers of 2026-11-30 after the review of design item 10 of
[status-slim.md](status-slim.md): "2: in #161" (build the `AGENTS.md` §9 redesign for record rows in
#161), then "D" (each row quotes the open items in the words of the source), after two consultants
(Opus 5.5, GPT-6.2 Astra) and the advisor found that option A2 (links and ids) misleads.
Checkpoint: plan (an `AGENTS.md` §9 redesign: its own plan and test strategy, approved by the owner)
Approval: owner, 2026-11-30, revision 5: "D" (after the exact text of option D was shown: the rule, the 7 rows, the change of design item 10 and the tests).

## The cause

The #131 and #137 rows of "Waiting on the owner" at `68d9215` dropped a part of their source (the
second R1-3 question of #131; the #137 ids without the ledger link). The lead agent wrote them in its
own short words, as design item 10 asked ("its open items in a few words"). Not in this redesign: rule
texts (`68c4efe`, D1) and shortened ledger rows (DQ-623, DQ-857, DQ-874; DQ-868 has its own owner
decision).

## Design

1. `docs/workflows/pull-request.md`: two new lines after the ready-check paragraph, with these words
   exactly: "A row of this rule links to its source and quotes each open item in the words of the source, in quote marks; "…" marks a cut. It gives no words of its own, so each item keeps one home, the source."
2. `docs/status.md`: the 7 rows of design item 10 become these rows exactly (each item is a quote
   from the linked source; "Needed by" stays "Not set"):
   | [#128](https://github.com/binhle312/cty1ng/pull/128#needs-human-review), [plan](plans/p3-ci-break-static.md): "Plan approval: … owner review pending"; "the owner decides if the exception for a claim bigger than its proof stays (DQ-630)" | Not set |
   | [#131](https://github.com/binhle312/cty1ng/pull/131#needs-human-review): "Plan approval: … owner review pending"; "Making `check:status` a required check is the owner's setting"; "The owner may turn rebase merges off."; "Proposal for the owner (R1-3, … The owner decides, and also where"; "`AGENTS.md` §4 could list `pnpm check:status`" | Not set |
   | [#133](https://github.com/binhle312/cty1ng/pull/133#needs-human-review): "Plan approval: … owner review pending"; "Plan revision 2 … owner review pending"; "The new `## Differences from the plan` section in both PR templates"; "Who may approve a design change of a plan" | Not set |
   | [#134](https://github.com/binhle312/cty1ng/pull/134#needs-human-review): "Plan approval: … owner review pending"; "The message format for unusual keys (DQ-735)"; "DQ-743 (open): … Home: the next PR that changes `docs/api.md` §1 (chief agent, 2026-11-18)" | Not set |
   | [#137](https://github.com/binhle312/cty1ng/pull/137#needs-human-review), [ledger](delivery-quality.md#5-live-issue-ledger): "The core/guard change above still needs the owner's review"; "Plan approval of part 1: … owner review pending"; "plan review: chief agent, with two changes … owner review pending"; "The rule covers `frontend/` and `shared/` tests with no helper there"; "No reviewer has checked the last records commit."; "For … DQ-852 the owner decides the redesign (`AGENTS.md` §9)" | Not set |
   | [#161](https://github.com/binhle312/cty1ng/pull/161#needs-human-review): "When does a status line need a date?"; "2 ledger rows name status lines that this PR removes"; "The top text of `docs/follow-ups.md` says that a P3 with a DQ id has no row there" | Not set |
   | [Plans](plans/README.md#plans-1): "owner review pending" | Not set |
3. Design item 10 of [status-slim.md](status-slim.md), bullet 2: "its open items in a few words" goes;
   the row quotes each open item in the words of the source (this file).
4. The lead agent makes the change: 2 new lines in `pull-request.md` against `1628da1` (6 against
   `233cec4`, with design item 10); the other files are records.

## Test strategy

A script (`tmp/leader/r5-check.mjs`, not in Git; its output goes into the PR description) reads the
7 rows and the linked sources (`gh pr view <n> --json body`, the linked files):

- T1: each quote, cut at "…", is in a source that its row links, and the parts of a cut are in one
  line of the source.
- T2: a row has no words of its own: only links, quotes and separators.
- T3: each open item of the C14 table of the #161 description (at `1628da1`, without the item that
  this approval answers) has a quote.
- T4: the check fails when any one quote is removed, and it fails on the rows at `1628da1`.
- T5: the rule text in `pull-request.md` equals the words of design point 1.
- T6: `pnpm check:status`, `check:index`, `check:breaks:static`; CI on the pushed head.

Not claimed: that the C14 list is complete; the older Waiting rows (the rule covers only the rows of
the ready-check paragraph); the rows of `docs/follow-ups.md`; PR descriptions; a CI check of the
rule; that the `#needs-human-review` link goes to the heading on a rendered PR page, unless the
build shows it.

## Review

Two new outside reviewers (Opus 5.5 high; GPT-6.2 Astra high, read-only) review the commits as new
work, rounds 1 and 2 (`docs/workflows/merge-bar.md`). Then a complete review of the final head.

## Risks

- A cut can hide a part: the #137 quote leaves out DQ-849 and DQ-850, which the owner answered; the
  ledger link gives the open ids.
- The quotes do not save words (241 words now; 262 after).
- The #161 row quotes the #161 description, which changes until the merge: run the script after the
  last publish.
