# Status

Current work, next work, open owner actions, and the slice register. See [Follow-ups](follow-ups.md)
for reported gaps. Find merged PRs in `git log` and on
[GitHub](https://github.com/binhle312/cty1ng/pulls?q=is%3Apr+is%3Amerged).

The lead agent and the owner update this page when a PR changes the current work, the next work
or what waits on the owner ([AGENTS.md §9](../AGENTS.md#9-definition-of-done-every-pr)).

## Now

- Shorten this page in [#161](https://github.com/binhle312/cty1ng/pull/161) ([approved plan](plans/status-slim.md)).
- Continue the [audit fixes before M3](audits/2026-11-05-repo-audit.md#owner-decisions). The owner watches more PRs before deciding whether to reopen [#69](https://github.com/binhle312/cty1ng/pull/69).
- The [`leader` skill plan](plans/leader-skill.md#revision-12-2026-11-28-keep-a-waiting-worker-team-busy) records its accepted limits. The [follow-up list](follow-ups.md) holds the remaining tests and fixes.
- The automated [security review](security.md#211-supply-chain-and-review) is off for now.

## Next

1. Finish the [P3 PRs before M3](audits/2026-11-05-repo-audit.md#owner-decisions) in the owner's order. Open items are in the [ledger](delivery-quality.md#5-live-issue-ledger) and [follow-ups](follow-ups.md).
2. Prepare the [style-only PR for the `max-params` places](audits/2026-11-05-repo-audit.md#owner-decisions).
3. The second audit, with the [audit workflow](workflows/audit.md).
4. Prepare the [M3 part briefs and specification work](development-plan.md#specification-work-before-m3a), then start each part with [EGM](workflows/egm.md).
5. Complete the owner's [whole-UI review after M3](#waiting-on-the-owner).

From M3 on, fix the P3 findings at the end of each milestone, before the next one starts ([merge bar](workflows/merge-bar.md#severity)).

## Waiting on the owner

| Item | Needed by |
| --- | --- |
| **UI review after M3** (owner, 2026-11-02): the owner reviews the whole UI once M3 is done; UI texts and UI standardisation wait until then. Open so far: the M2c texts (`design/components/bot-page.md` §10); "Required" (bot page) or "Type a name." (Create page) for an empty name; the disabled Discard of the bot save bar has no tooltip (ui-rules B5, found in the #59 review); the Always load switch of the bot's Skills tab is plainly disabled, with no tooltip and no focus, while its change is on its way (ui-rules B5, #59 review, 2026-11-03); the "+N" tile of the conversation icon: "+12" does not fit a 14 px cell at the 10 px minimum, so consider a +9 cap | End of M3 |
| Suggestions from the 2026-11-03 UI review, not approved rules: prefer "Type a name."; consider Up/Down instead of Alt+←/→ in vertical lists; use discard-specific dialog text when the owner stays on the page | UI review after M3 |
| D52 accepted (each run writes on its own branch and saves to the Library). An agent finishes the documents still missing: the M6 brief (its last open list), `domain-model.md` (`run_branches` and invariants), `architecture.md` (workspace operations, save queue, file claims), `security.md` §2.3, `realtime-events.md` (`library.*`), `conversation-rules.md` (run end). The owner approves the `run_branches` schema design (initial schema for M6). The generated SQL is approved in the slice PR | M6 plan |
| D54 accepted (the approved plan covers deletes and moves; run-end plan check): add the plan lists and `runs.plan_check` to `domain-model.md`, and approve the schema design. The generated SQL is approved in the slice PR | Spec pass of the first plan consumer (`development-plan.md`, Shared plan approvals) |
| D57 accepted (the plan card shows the run's progress; `mark_step`, configurable reminders, mark sources, `check_done` evidence): build it with the plan card | Plan card slice (M5b, M5c or M6) |
| D58 and D59 accepted (cross-conversation reading on request, Send to conversation, save notice when project memory changed): approve the FTS5 schema design (initial schema for the slice after M5b, owner 2026-10-26), and the instructions/goal change time and D59 snapshot schema design (initial schema for M6). The generated SQL is approved in each slice PR; UI design of the inbox, information card and memory notice in the slice plans | Next slice plan, M6 plan, Inbox plan |
| D53 accepted (web through provider web tools): check the default limits and approve the schema design for the bot setting and the run flag (initial schema for that milestone). The generated SQL is approved in the slice PR | Web access milestone plan |
| Login providers ([ideas/login-providers.md](ideas/login-providers.md) §7): choose the first tool, the cap rule for a provider with no price for each token, and the place of the slice in the order after M3. Decide if the Claude rule for plan credentials needs a question to Anthropic | When M3 ends, before the slice plan |
| D66 accepted (2026-11-11; each bot compacts its old history into its own summary, [D66](decisions/D66-each-bot-compacts-its-old-history.md)). An agent writes the documents still missing: `conversation-rules.md` §4, §6 and §9, `domain-model.md` (the summaries, the checkpoints, the compact record, `model_requests`, the new settings), `architecture.md` §6 and §11, `security.md` §2.13, `realtime-events.md`, `api.md`, `testing.md`, `requirements/conversation.md` and the brief of the slice. The owner approves the schema design, and the UI design of the Compact action, the failure notice and the summary view. The generated SQL is approved in the slice PR | Plan of the Compact slice (after M4-3) |
| The P3 list: one decision is still open. The owner answered the others on 2026-11-12; the ledger and the audit file have them. The rule for the audit P3 "A new assign can pin an older version" is written in [#114](https://github.com/binhle312/cty1ng/pull/114) (owner, 2026-11-13, question 12). Open: if a review round can close the six `partial` rows of #59 (DQ-011 to DQ-013, DQ-015 to DQ-017) | Before the P3 PRs end |
| Approve the M3 schema design for D46 (auto title) before it is written. The generated SQL is approved in the slice PR | M3 plan |
| Specify the data of the bot Usage tab (`design/components/bot-page.md` §9.6): task verdict on runs, setup change record, tile targets, Group by, run timings. Needs a schema design approval (initial schema for M3 and M7). The generated SQL is approved in the slice PR | M3 and M7 plans |
| Approve the M5b schema design: `projects.instructions_md`, `instructions_version`, `colour`, `pinned_position`, goal ≤ 500 chars, `memory_items.seen_at`, `memory_proposals` and the `model_requests` change (D63) (initial schema for M5b, `domain-model.md` §14). Claude Code stops for this approval before it writes them. The generated SQL is approved in the M5b PR | M5b plan |
| Draft [#107](https://github.com/binhle312/cty1ng/pull/107), the redesign of the break runner (five gaps): the owner's answers R1 to R11 | The #107 work |
| The proposal DQ-866 of [#135](https://github.com/binhle312/cty1ng/pull/135) (merged on 2026-11-19) waits for the owner, with the #107 questions (its home is #107) | The owner's #107 answers |
| [#128](https://github.com/binhle312/cty1ng/pull/128#needs-human-review), [plan](plans/p3-ci-break-static.md): "Plan approval: … owner review pending"; "the owner decides if the exception for a claim bigger than its proof stays (DQ-630)" | Not set |
| [#131](https://github.com/binhle312/cty1ng/pull/131#needs-human-review): "Plan approval: … owner review pending"; "Making `check:status` a required check is the owner's setting"; "The owner may turn rebase merges off."; "Proposal for the owner (R1-3, … The owner decides, and also where"; "`AGENTS.md` §4 could list `pnpm check:status`" | Not set |
| [#133](https://github.com/binhle312/cty1ng/pull/133#needs-human-review): "Plan approval: … owner review pending"; "Plan revision 2 … owner review pending"; "The new `## Differences from the plan` section in both PR templates"; "Who may approve a design change of a plan" | Not set |
| [#134](https://github.com/binhle312/cty1ng/pull/134#needs-human-review): "Plan approval: … owner review pending"; "The message format for unusual keys (DQ-735)"; "DQ-743 (open): … Home: the next PR that changes `docs/api.md` §1 (chief agent, 2026-11-18)" | Not set |
| [#137](https://github.com/binhle312/cty1ng/pull/137#needs-human-review), [ledger](delivery-quality.md#5-live-issue-ledger): "The core/guard change above still needs the owner's review"; "Plan approval of part 1: … owner review pending"; "plan review: chief agent, with two changes … owner review pending"; "The rule covers `frontend/` and `shared/` tests with no helper there"; "No reviewer has checked the last records commit."; "For … DQ-852 the owner decides the redesign (`AGENTS.md` §9)" | Not set |
| [#161](https://github.com/binhle312/cty1ng/pull/161#needs-human-review): "When does a status line need a date?"; "2 ledger rows name status lines that this PR removes"; "The top text of `docs/follow-ups.md` says that a P3 with a DQ id has no row there" | Not set |
| [Plans](plans/README.md#plans-1): "owner review pending" | Not set |

## Slices

| Slice | State | PR | Notes |
| --- | --- | --- | --- |
| M0 | merged | [#46](https://github.com/binhle312/cty1ng/pull/46) (M0a), [#48](https://github.com/binhle312/cty1ng/pull/48) (M0b), [#49](https://github.com/binhle312/cty1ng/pull/49) (M0c), [#50](https://github.com/binhle312/cty1ng/pull/50) (Impeccable snapshot) | Three parts (M0a tooling, M0b backend, M0c frontend), all merged 2026-10-30 |
| M1 | merged | [#51](https://github.com/binhle312/cty1ng/pull/51) (spec gap pass), [#52](https://github.com/binhle312/cty1ng/pull/52) (plan and M1a backend), [#53](https://github.com/binhle312/cty1ng/pull/53) (M1c brief), [#54](https://github.com/binhle312/cty1ng/pull/54) (M1b Skills page), [#55](https://github.com/binhle312/cty1ng/pull/55) (M1c backend maintenance) | Plan approved 2026-10-31 ([plan](plans/M1-skill-hub.md)), split into M1a (backend), M1b (Skills page) and M1c (event pruning, SQLite writer guard), all merged. Design approved: `design/components/skills-page.md` (round 8); D49 accepted. Round 16 moves the page to the bot page layout (agreed, #38) |
| M1c | merged | see M1 | Part of the M1 row; its own row in the plan |
| M2 | merged | [#20](https://github.com/binhle312/cty1ng/pull/20) (spec), [#56](https://github.com/binhle312/cty1ng/pull/56) (spec gap pass), [#57](https://github.com/binhle312/cty1ng/pull/57) (plan, M2a), [#58](https://github.com/binhle312/cty1ng/pull/58) (M2b), [#59](https://github.com/binhle312/cty1ng/pull/59) (M2c), [#66](https://github.com/binhle312/cty1ng/pull/66) (close fixes) | Plan approved 2026-11-01 ([plan](plans/M2-bots.md)); M2a merged 2026-11-01; M2b merged 2026-11-02; M2c (bot page, upgrade and assign cards) merged 2026-11-04. Agreed: `design/components/bots-page.md`, `create-bot-page.md` (with Clone), `bot-page.md` and the standards (round 9). Usage tab design agreed, its data open (M2 shows its empty state). Spec gap pass answered 2026-11-01 |
| M3 | UI design agreed | [#26](https://github.com/binhle312/cty1ng/pull/26) (spec) | Round 10: `design/components/conversation-page.md`, `composer.md`, `conversation-cards.md` |
| Login providers | not written | [#104](https://github.com/binhle312/cty1ng/pull/104) (idea note) | Bots that run on a CLI login (Copilot, Claude Code, Codex), not an API key. Start: after M3 (owner, 2026-11-11). Notes and the steps before code: [ideas/login-providers.md](ideas/login-providers.md) |
| Compact | not written | [#102](https://github.com/binhle312/cty1ng/pull/102) (decision D66, research note) | Each bot compacts its old history into a summary: auto compact at the history budget, and a Compact action for one bot (D66). Start: after M4-3 (owner, 2026-11-11) |
| M4 | UI design agreed | [#34](https://github.com/binhle312/cty1ng/pull/34) (spec) | Round 12: `design/components/conversation-page.md` §2 |
| M5 | UI design agreed | [#35](https://github.com/binhle312/cty1ng/pull/35) (spec) | Round 14: `design/components/settings-page.md`, `conversation-page.md` §2.4; key `bot_discussion_enabled` |
| M5b | UI design agreed | [#37](https://github.com/binhle312/cty1ng/pull/37) (spec) | Brief: `tasks/M5b-projects-and-memory.md`. Round 15: `design/components/memory-page.md`, `trash-page.md`, `conversation-page.md` §2.1a; D62, D63 accepted |
| M5e | not written | | Cross-conversation reading (D58); the next slice after M5b |
| M5c | UI design agreed | [#38](https://github.com/binhle312/cty1ng/pull/38) (spec) | Skills drafted by bots (D41, D64, D65 accepted). Round 16: `design/components/skill-draft-card.md`, `skills-page.md` §2a, §13, §17. Brief not written |
| M5d | not written | [#39](https://github.com/binhle312/cty1ng/pull/39) (spec) | Bots improve their skills from the owner's feedback (D51). D51 amendment 2026-10-27: saved test cases for each skill, approved by the owner |
| M6 | UI design agreed | [#41](https://github.com/binhle312/cty1ng/pull/41) (spec) | Round 17: `design/components/library-page.md`, `library-cards.md` |
| Inbox | not written | | Project inbox (D58, D59) |
| M7 | not started | | |
| M8 | UI design agreed | [#33](https://github.com/binhle312/cty1ng/pull/33) (spec) | Round 11: `design/components/flow-timeline.md`; Timeline only |
| M8b | not written | | Board map in the Flow pane (D30) |
| M8c | proposed | | Project-wide Board, read-only, after M8b (`design/components/left-bar.md` §5) |
| Avatars | not written | | Jelly and Pixel avatar styles, and the motion of the Bot animations setting |
| T2 | not written | | Material theme (D30) |
| M9 | not written | | VPS milestone |

States: `not started`, `not written` (no brief yet) or `proposed` → `planning` → `UI design review` → `UI design agreed` → `building` → `in review` → `merged`.
A slice can also be `blocked` (say on what in Notes).
