# Owner decisions in words

Brief: the owner, 2026-11-29, as the reviewer of `docs/plans/status-slim.md` (at `7fc3a3e`): "I have no idea what are "option A" nor `Approval: owner, 2026-11-28, revision 1: "Approve" (after the full plan was shown). The owner's decisions in it: Q1 A, Q2 A, Q3 A, Q4 A (section "Owner decisions"). Build after #160 merges.`". To the question "Do you want a rule so this does not happen again?": "Yes. This is something we should include in documentation optimization progress".
Checkpoint: plan (it adds a rule to the plans rules)
Approval: owner, 2026-11-29: "Let do as Advisor recommendations" (revision 2; revision 1 was shown to the owner in the lead agent's conversation only, not committed; after two consultants, Opus 5.5 and GPT-6.2 Astra, and the advisor's picks were shown): a rule for the whole plan, words first and a label only after them, with the link part kept; the ledger's §9 step form stays; only new and changed text; no line in `pull-request.md`; no CI check now; the change lands after #161 merges.
Approval: owner, 2026-12-01, revision 2, after review round 4: five answers on the end of the review of #162 (see "Owner decisions (2026-12-01, after review round 4)"); the design of rule 9 does not change.
Approval: owner, 2026-12-01, revision 3: the answer on a red `audit` (the last row of the table "Owner decisions (2026-12-01, after review round 4)") is replaced by the plan [decision-words-cross-spawn.md](decision-words-cross-spawn.md), which the owner approved.

## Problem
A plan names an owner decision by a label (`Q1 A`, "option A", "plan review round 2"). The label points to a page, a chat or a review that a reviewer cannot read, or to a table further down.

## Facts
| Fact | Source |
| --- | --- |
| The plans index has 8 rules. Rule 5 asks for "the owner's decisions in the file" with no form. Rule 2 asks for the `Brief:` and `Approval:` lines. | `docs/plans/README.md` at `95031d2` |
| The trigger, at `7fc3a3e`: line 10 "The owner's decisions in it: Q1 A, Q2 A, Q3 A, Q4 A" gives labels only; their meaning is in a table further down. Lines 3 and 30 also have labels ("option A of the lead agent's view", "owner q2 Q2 A"), and each also gives the decision in words. #161 rewrote these lines before its merge. | `git show 7fc3a3e:docs/plans/status-slim.md` |
| Label count at `d9923a9`, one shape only (`Q3 A`, `D2 C`, `C8 B`; the command is below the table): 50 files, with 78 lines in the ledger archive, 27 in `delivery-quality.md`, 22 plan files, and 15 code and test files. Not counted: "option A", "#127: D", "round 2". | `git grep -c` at `d9923a9` |
| The ledger's §9 step has 3 valid forms; one is `owner, <YYYY-MM-DD>, <page> Q<n> <option>`, which `pnpm records:counts` checks. | `docs/workflows/pull-request.md` ("The §9 step of a yes"); `scripts/lib/records-counts.ts` |

The label count command: `git grep -c -E '\b(Q[0-9]+|D[0-9]+|C[0-9]+) [A-D]\b' d9923a9`.

## Design
1. `docs/plans/README.md`, a new rule 9 after rule 8 (no rule number changes):
   "9. Write each owner decision in words: what the owner decided and what it applies to, or link to the place in the repository that says it. A label such as `Q1 A`, "option A" or "review round 2" can follow the words. It never replaces them."
2. Not changed: PR descriptions; the ledger (its §9 step form stays; a consultant proposed to write the decision in words in another cell of the same row, and that idea waits for a later plan that changes the ledger); old labels in other files (the rule is for new and changed text).

Test of the text, on `status-slim.md` at `7fc3a3e`: line 10 fails it (labels only). Line 30 passes (the words come first). Line 3 fails it (the label comes before the words; the approval says words first and a label only after them). Example for line 10: before "The owner's decisions in it: Q1 A, Q2 A, Q3 A, Q4 A"; after "The owner's decisions: [the home of the follow-ups, the Done log, a size check, and the pointer in D66](status-slim.md#owner-decisions-2026-11-28)", or the four answers in words.

## Criteria
1. `git grep -n -F 'Write each owner decision in words: what the owner decided' -- docs/plans/README.md` → base nothing; after one line, numbered 9.
2. `git grep -n -F 'It never replaces them.' -- docs/plans/README.md` → base nothing; after one line.
3. `pnpm lint`, `pnpm check:index` pass; CI green.

## Worker and reviewers
The lead agent makes the change (3 lines of rule and 1 index row). Two outside reviewers at the one checkpoint: Opus 5.5 high and GPT-6.2 Astra high, read-only. They compare each changed line with this Design, word for word.

## Owner decisions (2026-12-01, after review round 4)

| Question | Answer |
| --- | --- |
| Where the review fixes of #162 go (the PR has no milestone, and no text covered it) | In the table of the PR description. This answer is the exception for #162. Not claimed: that the search of `pull-request.md` finds these fixes |
| A pipe in a plan table (the cell count check of DQ-763 reads only the ledger tables) | No new design now. A follow-ups row records the broken row that the review found |
| When the review of #162 ends | As for #163 (`records-after-161.md`, section "Review", on the branch `records-after-161` until #163 merges): one fix commit; the same two reviewers check each fix, and read the whole final diff and the description for P1 and P2 only. The P3 points of that check go into one records commit with no new review. The review ends when no P1 or P2 is open. This is an exception to review guide §6 |
| The review fixes of #162 whose "Same cause" answer is yes | No new design now for these causes; they are an input of the later records design |
| Criterion 3 says "CI green", and `audit` is red (a `cross-spawn` advisory) | Accepted: `audit` is not a required check (`testing.md` §4), this PR does not change `pnpm-lock.yaml`, and the follow-ups row of the advisory is in #163 (not on `main` until #163 merges). Replaced by [decision-words-cross-spawn.md](decision-words-cross-spawn.md): the owner approved a change of `pnpm-lock.yaml` in this PR, and that plan asks for a green `audit` |

The owner's words: "D1 A, D2 A, D3 C, D4 A, D5 A" (the five questions above, in this order).
