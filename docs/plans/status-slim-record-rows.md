# Waiting rows give only links (design item 11 of status-slim)

Brief: the owner's answers of 2026-11-30 after the review of design item 10 of
[status-slim.md](status-slim.md): "2: in #161" (build the `AGENTS.md` §9 redesign for record rows in
#161), then "D" (each row quotes the open items in the words of the source), after two consultants
(Opus 5.5, GPT-6.2 Astra) and the advisor found that option A2 (links and ids) misleads; then "links only"
after the outside review of the revision 5 build.
Checkpoint: plan (an `AGENTS.md` §9 redesign: its own plan and test strategy, approved by the owner)
Approval: owner, 2026-11-30, revision 5: "D" (after the exact text of option D was shown: the rule, the 7 rows, the change of design item 10 and the tests).
Approval: owner, 2026-11-30, revision 6: "links only" (after the outside review of the build of revision 5 found that three quoted rows dropped a part of their source, and the exact text of links only was shown: the rule line, the 7 rows and the change of design item 10). The test strategy of revision 6 (T1 to T6 below) was not shown before that answer.
Approval: owner, 2026-11-30, revision 6 test strategy: "tests ok" (after T1 to T6 were shown in short words).
Approval: owner, 2026-11-30, revision 7: "A yes" (the Review section; recorded 2026-12-01, after the merge; [status-slim.md](status-slim.md), section "Owner decisions (2026-11-30 and 2026-12-01, recorded after the merge)").

## The cause

The #131 and #137 rows of "Waiting on the owner" at `68d9215` dropped a part of their source (the
second R1-3 question of #131; the #137 ids without the ledger link). The lead agent wrote them in its
own short words, as design item 10 asked ("its open items in a few words"). Not in this redesign: rule
texts (`68c4efe`, D1) and shortened ledger rows (DQ-623, DQ-857, DQ-874; DQ-868 has its own owner
decision).

## Design (revision 6)

Revision 5 quoted each open item. The outside review found that three quotes
dropped a part of their source (the #131, #137 and #161 rows), the same cause. Revision 6: a row
gives only links, so the writer chooses no text.

1. `docs/workflows/pull-request.md`: the two lines of revision 5 become one line, with these words
   exactly: "A row of this rule has only links to the sources that hold the items, with the heading or the file name of the source as the link text."
2. `docs/status.md`: the 7 rows of design item 10 become these rows exactly:

```markdown
| [Plans](plans/README.md#plans-1) | Not set |
| [#128: Needs human review](https://github.com/binhle312/cty1ng/pull/128#needs-human-review), [p3-ci-break-static.md](plans/p3-ci-break-static.md) | Not set |
| [#131: Needs human review](https://github.com/binhle312/cty1ng/pull/131#needs-human-review) | Not set |
| [#133: Needs human review](https://github.com/binhle312/cty1ng/pull/133#needs-human-review) | Not set |
| [#134: Needs human review](https://github.com/binhle312/cty1ng/pull/134#needs-human-review) | Not set |
| [#137: Needs human review](https://github.com/binhle312/cty1ng/pull/137#needs-human-review), [delivery-quality.md](delivery-quality.md#5-live-issue-ledger) | Not set |
| [#161: Needs human review](https://github.com/binhle312/cty1ng/pull/161#needs-human-review) | Not set |
```

3. Design item 10 of [status-slim.md](status-slim.md), bullet 2: the row has only links to the
   sources (this file).
4. The lead agent makes the change in `pull-request.md`.

## Test strategy

A script (`tmp/leader/r6-check.mjs`, not in Git; its output goes into the PR description):

- T1: each of the 7 rows has only links and separators in its first cell, and "Not set" in its
  second cell.
- T2: each link text is the heading or the file name of its target: "#<n>: Needs human review" for
  `pull/<n>#needs-human-review`, "Plans" for `plans/README.md#plans-1`, the file name for a file.
- T3: the rows link the six PRs of design item 10 and the plans list, and #128 and #137 also link
  their plan file and the ledger.
- T4: the check fails on the rows at `7b36220` (quotes) and `1628da1` (own words).
- T5: the rule text in `pull-request.md` equals the words of design point 1, and the two lines of
  revision 5 are gone.
- T6: `pnpm check:status`, `check:index`, `check:breaks:static`; CI on the pushed head.

Not claimed: that a linked section holds only open items (the C14 table of the #161 description
says which are open); the older Waiting rows; a CI check of the rule; that the
`#needs-human-review` link goes to the heading on a rendered PR page (the rendered heading has no
id).

## Review

Two new outside reviewers (Opus 5.5 high; GPT-6.2 Astra high, read-only) review the commits as new
work, rounds 1 and 2 (`docs/workflows/merge-bar.md`). Then a complete review. Revision 7 (answer A):
that complete review reads the head before one last commit that only adds rows to `docs/follow-ups.md`;
that commit and the PR description get one narrow check, not a new complete review.

## Risks

- The owner sees no list of items in `docs/status.md`, and follows a link to each source. Not claimed: where a browser lands on a PR page.
- A linked section of a merged PR also holds answered items.
