# Records after #161

Brief: the owner's sentences of 2026-12-01, after the merge of #161: "let follow advisor recommendation" (a
records PR first, with a fixed scope) and "Let follow the agreed answers." (the agreed answers to the open
points of #161; the list is in [status-slim.md](status-slim.md), section "Owner decisions (2026-11-30 and
2026-12-01, recorded after the merge)").
Checkpoint: plan (records only; the PR closes ledger rows and ends a prevention trial, so the owner approves
the plan)
Approval: owner, 2026-12-01, revision 1: "let do as all recommended" (after the plan was shown with the
decisions D1 to D6 and a recommendation for each; revision 1 is the design of the lead agent's plan revision 6b in short (its change C6), which the owner chose; the full text of revision 6b is not in the repository). The answers are in "Owner decisions" below.
Owner, 2026-12-01: the redesign of [records-after-161-redesign.md](records-after-161-redesign.md), revision 1, replaces, for the rest of #163, the Review section of revision 1, its "records only" checkpoint, and the reason "records only" of its Guide line: the reason is now that the PR changes no page, command, action or choice of the app. It also replaces the promise that each changed DQ row keeps its Same cause cell, for DQ-866, DQ-868 and DQ-869 (owner, 2026-11-19, #135 page Q6 A).

## Design

1. `docs/status.md`: the Now line of draft #161 goes. The #161 row of "Waiting on the owner" stays: no
   record in `docs/` holds owner-approved words for note F6-3 (the follow-ups row on the two
   owner-approved texts of #161 still asks for them).
2. The plans of #161:
   - `status-slim.md` gets Approval lines and one section with the owner's decisions of 2026-11-30
     (questions A and B) and of 2026-12-01. Its three quoted rule texts become literal text, and its test
     strategy loses a build fact.
   - `status-slim-record-rows.md` loses its build facts. Its Review section says what answer A decided
     (D3b).
   - The 5 (a) answer of `status-slim.md` notes that the records PR comes first.
   - The index rows of both plans name the new approvals.
3. `docs/follow-ups.md`:
   - These rows go: the three rows of the plan work above; the four rows that copy ledger rows (DQ-443,
     DQ-427, DQ-428, DQ-429); the row whose target is #133.
   - The row on the open owner items of #135 loses its PR template part (D1).
   - The rows on the CLI check, on the two owner-approved texts and on the date of a status line get a
     link to the owner's decisions; their open work stays (D3c).
4. `docs/delivery-quality.md`:
   - DQ-864 and DQ-873 become `fixed`, with search evidence (agreed answer Q2).
   - DQ-772 (D1), DQ-859 (D3a) and DQ-862 (D5) become `fixed`.
   - DQ-852 stays `open`, with its old text corrected.
   - The trial row "Build facts that a builder wrote in a plan went false with later commits" gets the
     state `failed` and its end.
   - Each changed DQ row is 600 bytes or less, and keeps its type and Same cause cells.
   - `pnpm records:counts --write` writes the counts.
   - The PR description lists the words that a shortened ledger row loses.
5. `docs/workflows/pull-request.md` and `p3-records-counts.md`: the approval of the PR template as the one
   home of the PR form (D1).

## PR description and checks

- The template form. A table maps each item of the final "Needs human review" section of #161 to its record.
- "Guide: not changed" (records only). "Not changed, on purpose": the open parts of the follow-ups rows that
  design item 3 keeps.
- Follow-ups: the words of `pull-request.md` step 9 when the ledger is above its limit.
- Needs human review: one line for each item, each with a link to the owner decisions of this plan.
- Before each push: steps 5 to 9 of `pull-request.md`, with a search of the records and the description for the
  old texts and the ids that change state.
- On the final head: each check of `AGENTS.md` §4 and `check:breaks:static`, and CI of the pushed head.

## Review

Two new read-only outside reviewers: Claude Opus 5.5 and GPT-6.2 Astra, both at `high`.

1. Round 1 is a complete review of the diff and the PR body.
2. Each finding gets a disposition when it is found: a fix in the fix commit of that round, a row, or an
   owner decision. A P3 that its round fixes needs no row, and the PR description names the fix. A P3 that
   stays open gets a row. A P3 about a DQ row changes that row.
3. The same two check the fixes, and they read the whole final diff and body for P1 and P2 only. A P1 or P2
   found then gets a fix and one more check of that commit by the same two.
4. The review ends when both reviewers verified the fix of each P1 and P2, and none is open.
5. The P3 rows of the last check go in one records-only commit, which the PR description names. Its checks
   run, and it gets no new review.

This is an exception to "a complete review of the final head" in review guide §6 (D2).

## Owner decisions (2026-12-01, "let do as all recommended")

| Decision | Answer |
| --- | --- |
| How does DQ-772 close? | `fixed`: `pull-request.md` names the approval, revision 5 of `p3-records-counts.md` gets an Approval line, and the follow-ups row on #135 loses its PR template part (D1) |
| How does the review end? | As in "Review" above, also the rule that a P3 that its round fixes needs no row (D2) |
| Three additions to the scope | Yes to each: (a) DQ-859 closes with the correction of the trial text; (b) the Review section of `status-slim-record-rows.md` changes; (c) the follow-ups rows on the CLI check, on the two owner-approved texts and on the date of a status line change (D3) |
| The ledger rows above 600 bytes (`pull-request.md`, step 7) | An exception for the rows that this PR does not touch, as #161 had. This PR shortens DQ-859 (D4) |
| How does DQ-862 close? | `fixed`: the §2 sentence loses its hand list of PR notes (D5) |
| A plan file for this PR | Yes: this file (D6) |
