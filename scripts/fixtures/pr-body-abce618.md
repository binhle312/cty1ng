## What

Records only, after the merge of #161. The plans of #161 get the owner's decisions of 2026-11-30 and 2026-12-01 in one section. Follow-ups rows whose work is done, or that copy ledger rows, go. Ledger rows of the decided items and the trial row on build facts in plans change by their own conditions. `pull-request.md` names the owner's approval of the PR template. No code changes.

```text
docs/plans/records-after-161.md   new: the plan of this PR (owner, 2026-12-01)
docs/plans/status-slim.md         Approval lines, a section of the owner's decisions, literal quoted links, no red-run fact
docs/plans/status-slim-record-rows.md   no build facts; revision 7 of its Review section
docs/plans/README.md, p3-records-counts.md   the new approvals
docs/follow-ups.md                8 rows go, 4 rows change, 2 new rows
docs/delivery-quality.md          6 rows change, the trial row, the §2 sentence, counts
docs/status.md                    the Now line of draft #161 goes
docs/workflows/pull-request.md    line 5: the template approval
```

## Why

The plan: [docs/plans/records-after-161.md](docs/plans/records-after-161.md). The owner approved it on 2026-12-01 ("let do as all recommended"). The owner's decisions after #161 are in [docs/plans/status-slim.md](docs/plans/status-slim.md), section "Owner decisions (2026-11-30 and 2026-12-01, recorded after the merge)".

## Acceptance criteria

Head `abce618` unless a row says otherwise.

| AC | Evidence |
| --- | --- |
| 1. `docs/status.md`: the Now line of draft #161 goes; "Waiting on the owner" does not change | `git diff 95031d2 abce618 -- docs/status.md`: one removed line. The #161 row stays: see the table "The #161 Waiting row" below |
| 2. The plans of #161 (design item 2) | `git diff 95031d2 abce618 -- docs/plans/`. The three quoted rule texts use `\[text\](target)`. The build facts that the follow-ups row on the two plans named are gone: `grep -n "41f21d3\|7b36220\|1628da1\|233cec4" docs/plans/status-slim.md docs/plans/status-slim-record-rows.md` gives one line, test T4 of the revision 6 test strategy, which names the commits of its fixtures. Not claimed: that the plans hold no other build fact (Opus R1-3 names `status-slim.md` lines 145 and 155 to 156) |
| 3. `docs/follow-ups.md` (design item 3) | `git diff 95031d2 abce618 -- docs/follow-ups.md`: 8 rows removed (the three plan rows, the rows of DQ-443, DQ-427, DQ-428, DQ-429, the row with target #133); 4 rows changed (the #135 template part; the CLI check, the owner-approved text and the date rows get a link to the decisions); 2 new rows (round 1: the `audit` advisory, the top text of the ledger) |
| 4. Ledger rows of design item 4 have the evidence of their conditions | DQ-873: `git show d9923a9:docs/status.md \| sed -n 60p` names DQ-837; DQ-864 and DQ-873: `git grep -n -e "#136" -e "pull/136" -e "#138" -e "pull/138" abce618 -- docs/status.md`: no line. DQ-852: `gh pr checks 137`: 15 checks, each `pass`, on the merge commit of head `16ce1c1` (`gh pr view 137 --json headRefOid`). DQ-859: the trial row links the archive. DQ-862: the §2 sentence has no hand list. DQ-772: `docs/workflows/pull-request.md:5` |
| 5. Each changed DQ row is 600 bytes or less | The step 7 command of `pull-request.md` prints the 16 rows of the D4 exception and no other row |
| 6. The plan file | `pnpm check:index`: ok. `docs/plans/README.md` has its row |
| 7. Gates | At `abce618`, run by the lead agent one at a time, each exit 0: `pnpm lint`, `pnpm typecheck`, `pnpm check:index`, `pnpm check:events`, `pnpm check:status`, `pnpm records:counts`, `pnpm --filter backend db:check`, `pnpm test` (141 files, 2829 tests passed), `pnpm build && pnpm check:bundle`, `pnpm gen:api` (then `git status --porcelain`: no change), `pnpm check:breaks:static scripts/breaks/pr-163.json --base origin/main` (no list; no test changed), `pnpm e2e` (104 passed). The same set passed at `1e75a62`. `abce618` is the last commit. CI of `abce618`: each check passes except `audit` (cross-spawn, critical; this PR does not change `pnpm-lock.yaml`; `main` passed it at `95031d2`; the new follow-ups row) |
| 8. Guide not changed | `seed/skills/using-the-app/SKILL.md` has no diff. Guide: not changed: records only; the owner gets no new page, command, action or choice |

The search before the push: `grep -rn` of `docs/` for "names DQ-578", "DQ-540 and DQ-688", "next after #161", "owner review pending)", "#135 waiting row" and the ids DQ-772, DQ-852, DQ-859, DQ-862, DQ-864, DQ-873. I read each hit outside the changed rows: the #137 and #138 register rows (DQ-852, DQ-873 in their ranges); the search cells of DQ-855, DQ-856 and DQ-860 (DQ-873); the `plans/README.md` row of `p3-skills-page-orders.md` and line 5 of that plan ("owner review pending" of other plans); the row ranges in `p3-records-counts.md` (DQ-852, DQ-873); the DQ-864 cause in `status-slim.md` design item 10. None of them is false now. I did not read the hits in `delivery-quality-archive.md` (closed rows, such as DQ-702 and DQ-777). Not claimed: that no other text in `docs/` is made false by these changes.

### The #161 Waiting row

Each item of the `Needs human review` section of #161 and the record in `docs/` that holds it.

| Item of #161 | Record |
| --- | --- |
| `AGENTS.md` §9 line; `check:status` and CI; the D66 link | `docs/plans/status-slim.md`, Approval of revision 1 |
| The ready-check rule text (design item 10) | `docs/plans/status-slim.md`, Approval of revision 4 |
| The rule line of revision 6 and the 7 rows | `status-slim-record-rows.md`, Approval of revision 6 |
| Owner question 1 (1a, 1b) | `docs/plans/status-slim.md`, "Owner decisions (2026-11-30, words of the ready-check rule)" |
| Owner questions 2 and 3 | `status-slim-record-rows.md`, Brief and Approvals of revisions 5 and 6 |
| The revision 6 approval and "tests ok" | `status-slim-record-rows.md`, Approval of the test strategy |
| Owner questions 4 to 6 | `docs/plans/status-slim.md`, "Owner decisions (2026-11-30, questions 4 to 6 of the PR)" |
| Owner questions A and B | `docs/plans/status-slim.md`, the new section; `status-slim-record-rows.md`, revision 7 |
| Note F6-3 and "Open (Opus C-5)": the words of the ready-check rule | **Open.** The agreed answer Q5 gives only the direction; the follow-ups row on the owner-approved text asks for the words. So the #161 row stays |
| Note R4-6 | `docs/plans/status-slim.md`, the new section, R4-6 |
| "Open (Opus C-1)": the trial | `docs/plans/status-slim.md`, the new section, Q6; the trial row of the prevention actions |
| DQ-772 | The DQ-772 row; `docs/plans/status-slim.md`, the new section, Q4 |
| Rule texts of design item 9; the step 6 sentence | `docs/plans/status-slim.md`, Approval of revision 3 |
| When does a status line need a date? | `docs/plans/status-slim.md`, the new section, Q1 |
| DQ-864, DQ-873, DQ-852 | Their ledger rows; `docs/plans/status-slim.md`, the new section, Q2 |
| The top text of `docs/follow-ups.md` and the 4 rows that copy ledger rows | The rows are gone; `docs/plans/status-slim.md`, the new section, Q3 |
| The #131 question on rebase merges | `docs/plans/status-slim.md`, the new section, Q8 (the #131 row stays for its other items) |
| Same cause twice (status did not name owner items) | `docs/plans/status-slim.md`, "Owner decisions (2026-11-30, same cause)", 1A |
| "Not claimed" of the red runs | `docs/plans/status-slim.md`, "Owner decisions (2026-11-30, questions 4 to 6 of the PR)", question 4 |
| The old ledger rows above 600 bytes | `docs/plans/status-slim.md`, "Not in scope" (owner, 2026-11-29) |
| Claims made smaller (C14, the 2A row, C15); Astra N-3; the "Same cause? No" cells; the CRLF break | Not open owner items: notes of claims and checks, with no question or approval |

### Words that the changed ledger rows lost

The text of each "Fix and verification" cell at `95031d2` that the cell at `abce618` does not have. The Same cause text of each row is the same.

| Row | Removed words |
| --- | --- |
| DQ-772 | "`9ed673e`: the text names DQ-152 and "owner review pending"." "Home of the approval: the owner, when merging #135." |
| DQ-852 | "done: the lead agent's words are in both records." (only "(b) done." stays; the row has no room); "status.md names the run;" |
| DQ-859 | "Home: the owner decides (lead agent, 2026-11-19)." "The next records turn corrects the §7 text; this row closes then." |
| DQ-862 | "Home: the next records turn that edits §2." |
| DQ-864 | "The records turn: the #135 waiting row names DQ-578 (no review checked it); the counts stay." |
| DQ-873 | "Corrected by #135; no review checked it." |

## Edge cases (one table for each changed screen, `testing.md` §3)

No changed screen.

## Differences from the plan

- `records-after-161.md` got corrections after the reviews (no design change, plans rule 6): the Approval says that revision 1 is the lead agent's revision 6b, and the file now names the criteria of revision 6b that it did not name (the #161 owner-item table, the row-size rule, the 5 (a) note, the description form, the checks).
- Texts that differ from the exact words of revision 6b: the DQ-852 cell keeps "open until a full run on the final head" (revision 6b had a new text without it; Astra R1-6); the follow-ups row on #135 gets a clause on its other owner items (Opus R1-6); two new follow-ups rows (the `audit` advisory, the top text of the ledger).

## Needs human review

- D1, the PR template approval: [Owner decisions, D1](docs/plans/records-after-161.md). `pull-request.md` line 5 names it.
- D2, the review end of this PR, an exception to review guide §6: [Owner decisions, D2](docs/plans/records-after-161.md).
- D3, three additions to the scope: [Owner decisions, D3](docs/plans/records-after-161.md).
- D4, the exception for the 16 ledger rows above 600 bytes: [Owner decisions, D4](docs/plans/records-after-161.md).
- D5, the §2 sentence loses its hand list: [Owner decisions, D5](docs/plans/records-after-161.md).
- D6, the plan file of this PR: [Owner decisions, D6](docs/plans/records-after-161.md).
- The date row of `docs/follow-ups.md` no longer says "The owner decides the words": agreed answer Q1 gives the words of `merge-bar.md`. Those words are the consultants', which the owner accepted with "Let follow the agreed answers.".
- Same cause: the rows of the fixes table that end with "The owner decides" are open for the owner: answers where Astra and the lead agent differ, and causes with no §9 step.
- Claims made smaller (`AGENTS.md` §9): AC 2 (build facts) and the search sentence, each with `Not claimed`.
- Severity: Astra rated R1-1 to R1-6 P2. Opus had matching findings for two of them (R1-1, R1-3) and rated those P3. Each has a fix.
- Six ledger rows for round 1 were added in `cfd335f` and removed in `abce618`: a PR with no milestone needs no register entry (`delivery-quality.md` §7 step 1), and #161 kept its review fixes in its description. The lead agent added them on the advisor's advice; the advisor then took back that advice.

## Docs updated

- The files in "What". `docs/status.md`: this PR changes the current work (the Now line of #161).

## Folder indexes

- `docs/plans/README.md`: a row for `records-after-161.md`; the rows of `status-slim.md`, `status-slim-record-rows.md` and `p3-records-counts.md` name the new approvals. `pnpm check:index` passes.

## Records

Ledger rows DQ-772, DQ-852, DQ-859, DQ-862, DQ-864 and DQ-873, and the trial row of the prevention actions, in `docs/delivery-quality.md`. This PR has no milestone, so it adds no ledger row and no register row (`delivery-quality.md` §7 step 1). The review fixes are in the table below. `pnpm records:counts` passes. This description holds no state, count, fix commit or round result of a row.

## Defect and review fixes (when a review found something)

Reviewers: Claude Opus 5.5 (high, subagent) and GPT-6.2 Astra (high, Codex, read-only). Round 1: a complete review of `1e75a62` (Opus R1-1 to R1-6; Astra R1-1 to R1-10). Fix check 1 of `cfd335f` by the same two (Opus F1-1 and one note; Astra F1-1 to F1-7; the Astra session is new, with the round 1 report as its handoff, because the old one reached 53% of its context). The fixes of fix check 1 are in `abce618` and this description. Fix check 2 of `abce618`, the last check (plan, Review, items 3 and 4): Opus: no P1 or P2; Astra: F2-1 and F2-2 (P2: the Same cause answers below), F2-3 to F2-5 (P3). The corrections after fix check 2 are in this description only, and no reviewer checked them. The review stopped after the last check: item 4 of the plan's Review (both reviewers verified the fix of each P1 and P2) is not met, because Astra's F2-1 and F2-2 stay open. The owner decides. The Astra session ended at 64% of its context after fix check 2. Searches: `grep -h -i <pattern>` of `docs/delivery-quality.md`, `docs/delivery-quality-archive.md` and `docs/lessons-learned/*.md`; the hits are DQ ids and lesson files (none unless named).

| Commit | Finding | Same cause as an earlier fix? |
| --- | --- | --- |
| `a338c4e` | Astra R1-1, Opus R1-4: the top text of the new section called the consultants' rule words of Q1 the owner's | Yes: a claim bigger than its proof (search `owner approved them`: DQ-066, DQ-566; also the 2A row of #161); fixed answer (AGENTS.md §9, owner 2026-11-11) |
| `a338c4e` | Astra R1-2: revision 7 of `status-slim-record-rows.md` asked for a complete review of the final head and then one more commit | No, in the lead agent's view (search `final head`: DQ-222, DQ-538, DQ-679, DQ-852): DQ-222 was a review rule with no exception text; here an old clause stayed next to the new exception. Astra (F1-2, F2-1) says yes, as DQ-222. The owner decides |
| this description | Astra R1-3, Opus R1-1: the words that the shortened rows lost were not listed | Yes: a row that is shortened by hand loses facts (search `shortened`: DQ-623, DQ-857, DQ-868, DQ-874); §9: owner, 2026-11-19, #135 page Q4 A (a script prints the removed words; home: the next PR that changes `scripts/lib/records-counts.ts`) |
| `a338c4e`, `abce618` | Astra R1-4, Astra F1-4: the plan file did not name the plan revision that the owner chose, nor all of its criteria | No, in the lead agent's view (search `revision line`: DQ-807): DQ-807 was a missing revision line; here the line named only the revision in the repository. Astra (F1-2, F2-1) says yes, as DQ-807. The owner decides |
| `a338c4e` | Astra R1-5: the F6-3 row copied R4-6; the date row kept its answered question as open | Yes: a hand copy of a record fact (search `copied by hand`: DQ-266, DQ-279, DQ-819, DQ-862, DQ-864; and `listed the answered`: DQ-633); §9: owner, 2026-11-18, q4 Q3 A (one home for each record fact) |
| `a338c4e` | Astra R1-6: DQ-852 lost its condition "open until a full run on the final head" | Yes: as R1-3 (DQ-868); §9: owner, 2026-11-19, #135 page Q4 A |
| this description | Astra R1-7, Opus R1-3, Astra F1-5, F1-6, F2-3, F2-4, Opus F1 note: the search claim, the claim on build facts, the ratings given to Opus | Yes: a claim bigger than its proof (search `claim bigger than`: DQ-843, DQ-873 and 93 more; lesson `claim-bigger-than-its-proof.md`); fixed answer (AGENTS.md §9, owner 2026-11-11) |
| this description | Astra R1-8, Opus R1-2, Astra F2-4: row states and Same cause answers repeated in the description; one link for D1 to D6 | Yes, as DQ-848 (search `gave the states`: DQ-848); its redesign waits on the owner (§9, DQ-848). The owner decides |
| `a338c4e` | Astra R1-10: the removal of the red-run fact also removed the second test ("limits only the status file") from the proof sentence; both breaks stayed | Yes in kind: a text shortened by hand lost a fact (search `shortened`: DQ-868, about ledger rows). The owner's step for DQ-868 covers ledger rows only, so this plan case has no §9 step. The owner decides |
| `a338c4e` | Opus R1-6: the condition that the other #135 owner items are checked had no record | Yes, as DQ-864: an item that waits on the owner had no record (search `did not name`: DQ-864 and 19 more); §9: owner, 2026-11-30, `status-slim.md` revision 4, decision 1A (owner items keep a home after the merge); here the home is the follow-ups row on #135 |
| `abce618` | Astra F1-1: the register row of #163 had no round rows | No (search `no milestone`: DQ-203 to DQ-206, other causes): the register row went against `delivery-quality.md` §7 step 1, and it is gone |
| this table | Astra F1-2, F2-2, Opus F1-1: Same cause answers that searched their own words and missed earlier rows | Yes, as DQ-844 (search `searches of their own words`: DQ-844, DQ-858); §9: owner, 2026-11-19, morning Q4 A (the records check reruns the search). That check reads only ledger rows, and this PR has none. The owner decides |
| `abce618` (gates) | Astra F1-3: no full run of the gates on the head of the fix | Yes in kind, as DQ-679 (search `gate rows`: DQ-679): gates on an older commit than the reviewed head. The applied lesson `full-gate-before-the-report.md` asks for the full gates before a report; they ran at `abce618` before the report to the owner, and AC 7 gives them |
| open (follow-ups rows) | Opus R1-5: the red `audit` check; Astra R1-9, F1-7, F2-5: the top text of the ledger | Not fixed here (P3) |

## Follow-ups (not done here)

- `wc -c < docs/delivery-quality.md` at `abce618`: 92994 bytes, above the limit of §7 step 6. A move of the closed rows is due, in a PR of its own (`pull-request.md`, step 9). Opus notes that §7 step 6 also says to ask the owner if a move leaves the file above the limit; #151 made such a move.
- #162 (open) changes `docs/follow-ups.md` and `docs/plans/README.md` too. `git merge-tree` of the two branches gives a conflict in both files. The PR that merges second resolves it.
- Before Ready: the open owner items of this PR need the owner's answers, or a row in "Waiting on the owner" (the ready check of `pull-request.md`).
- Not changed, on purpose: the rest of the follow-ups rows on #138 and the six PRs, on the ready-check words and on the date of a status line; their PRs own them.
- This PR edits Now of `docs/status.md`: one of the five PRs that the follow-ups row of decision 2A counts.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
