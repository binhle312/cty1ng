# Testing

This document owns how the app is verified. The goal is that an agent can prove a change works
without a human clicking around, and that a human reviewer can trust the proof.

Choose the relevant test layer and cases. The required CI gates and evidence rules still apply.

## 1. Layers

| Layer | Tool | Location | What it proves | Speed |
| --- | --- | --- | --- | --- |
| Rules | Vitest, table-driven (`it.each`) | next to `*.rules.ts` | Routing, budget, history window, mention parsing | ms |
| Service + DB | Vitest, temp SQLite file per test | next to `*.service.ts` | Invariants (`domain-model.md` §12), transactions, events written | fast |
| API | Vitest + Hono's `app.request()` (no network) | `backend/test/api/` | Status codes, error codes, schemas, origin checks | fast |
| Agent | Vitest + the fake model adapter (AI SDK mock model) | `backend/src/core/runs/` | Prompt assembly, tools, provenance, streaming, cancellation | fast |
| Port contracts | Vitest, one suite per port run against every adapter (D35) | `backend/test/contracts/` | Each adapter honours its port: replay and ordering (transport), transactions (unit of work), lease and retry (queue), streaming and usage (model) | fast |
| Security | Vitest | `backend/test/security/`, and next to the code they check (upload tests, `frontend/src/components/ui/markdown.test.tsx`) | `security.md` §3 | fast |
| Frontend unit | Vitest + Testing Library | next to the code in `frontend/src/` | Components, reducer, mention autocomplete, icon composition | fast |
| End to end | Playwright, fake model | `frontend/test/e2e/` | User journeys across the real backend | slower |
| Repository checks | CI scripts | — | Generated client up to date; event type lists match; import rules; folder indexes complete | fast |

## 2. The fake model

Tests never call real providers (`AGENTS.md` §8).

- The backend accepts `FAKE_MODEL=1`; the catalog then exposes `fake:scripted` and
  `fake:effort` (both available with no key, `domain-model.md` §4) next to the entries of
  `config/models.yaml`, and `app/compose.ts` wires `adapters/model/fake/` instead of the AI SDK
  adapter for both. It builds on the AI SDK's mock language model, so streaming and usage have
  the real shapes. `fake:effort` has efforts, so the Create page's effort menu and a clone to
  another model can be tested end to end.
- **Fake mode does not depend on the developer's keys** (M2 spec gap pass, owner 2026-11-01).
  The Playwright servers clear every `*_API_KEY` variable, and Vitest's test config passes an
  environment with none, so the
  real catalog entries are always unavailable and grey in tests, whatever `.env` holds.
  Provider tools are tested in service tests with a test catalog, not end to end.
- The fake reads a **script** keyed by bot slug from `backend/test/fixtures/fake-scripts/*.yaml`:

  ```yaml
  ba:
    - when_contains: "login"
      tool_calls:
        - load_skill: {name: write-user-stories}
        - write_file: {path: user-stories/login.md, content: "# Login stories\n..."}
      reply: "I wrote user-stories/login.md. @Designer can you sketch the screens?"
  designer:
    - reply: "Two screens: sign-in and reset. @BA agreed?"
  ```

- Streaming is simulated by splitting the reply into chunks, so delta handling is tested.
- Title requests (D46) read the reserved key `_titles`. Bot slugs come from names as kebab case (D19)
  and never contain `_`, so the key never collides with a bot. Each entry gives a `title`, or a `fail` (`error`, `timeout`
  or `empty`), and an optional `delay_ms`. With no matching entry the fake answers "Test
  title". The helper counts title calls and the calls in flight, so a test can assert
  that no call happened, or that multiple title requests were in flight at the same time.

  ```yaml
  _titles:
    - when_contains: "login"
      title: "Login page user stories"
      delay_ms: 500          # lets a test rename the conversation during the call
    - when_contains: "fail"
      fail: timeout
  ```
- **Tool faults.** A tool call in a script can carry `force: error` (with an error code) or
  `force: empty`. The agent test helper then returns that result instead of running the tool.
  Use real inputs first where they exist (a missing file, a path outside the write scope, bad
  arguments); use `force` only for faults that a test cannot cause in another way.

  ```yaml
  ba:
    - when_contains: "read the spec"
      tool_calls:
        - read_file: {path: requirements/spec.md}     # file does not exist: real not_found
        - list_files: {path: requirements/, force: empty}
        - load_skill: {name: write-user-stories, force: {error: internal}}
      reply: "I could not read requirements/spec.md, so I did not start the stories."
  ```

  The fake model is scripted, so it cannot prove that a real model is honest about a failure.
  The tests prove what the app does: the error reaches the model, the step shows the error, and
  the run continues (`conversation-rules.md` §4, "Tool results").
- A helper `fakeModel(scripts)` is available to backend tests; Playwright starts the backend
  with `FAKE_MODEL=1` and a chosen script set.

## 3. What must be tested

### Domain (`decideRuns`)

One table row per case in `conversation-rules.md` §1 and §2, plus:

- budget reset on human message and on edit;
- an edit that drops a mention does not run that bot;
- mention order and duplicates;
- three bots mentioned with one turn left;
- pending, removed, deleted and unavailable bots;
- a bot mentioning itself;
- limit lowered below `used` mid-discussion;
- discussion off with bot mentions present.

`visibleHistory`: `history_from_seq` cut, branch path selection, `(you)` labelling, size
trimming with the omission marker, and a later bot from the same message seeing the earlier
bots' replies (D31); the shared history budget (D32) with a small and a large
`context_window`, the per-bot `history_share_pct` (10, 40, 80), newest-first filling across transcript and runs, and
`run_history` excluding runs from an abandoned branch.

Run status reactions (UI-3.18): a Vitest reducer test that `run.queued` adds one clock reaction
per bot and `run.started` or a cancel removes it, including replayed events; `run.finished`
(done, failed, stopped) adds no reaction.

### Services and API

Each invariant in `domain-model.md` §12 has a named test (`invariant 01: model is immutable`
…). Plus: skill import preview/apply (including "changed since preview" → 409), clone
templates, upgrade dialog only moving checked pins, deprecation rules, edit while running →
409, branch switching picks the newest leaf, event `seq` strictly increasing, replay after
`Last-Event-ID`, `reset` for an old cursor.

### Agent

Prompt contains persona, rules block with correct numbers, always-loaded bodies, on-demand
list; `load_skill` returns the pinned version (not latest); `run_skills` matches; Stop cancels
mid-stream and keeps partial text; retry after a crash reuses the same message.

Faults (`conversation-rules.md` §4, "Tool results"), one named test each:

- a tool error (`not_found`, `outside_write_scope`, forced `internal`): the next model request
  holds `{error, message}` as the tool result, the `run_steps` row has `status = error` with the
  code, and the run ends `done`, not `failed`;
- an empty result (`list_files` on an empty folder): the tool result is `{files: []}` and the
  step is `ok`;
- bad input from the model: arguments that fail the Zod schema give `invalid_arguments`; an
  unknown tool name gives `unknown_tool`; neither runs any tool code;
- an `internal` error sends no stack trace or exception text to the model, the events or the API;
- the prompt contains the line "If a tool returns an error or no data, say so";
- a model that calls a failing tool again and again stops at `request_limit`.

### Run and handoff behaviour

Lessons from an earlier prototype. Each needs a named test in the slice that builds it:

1. A run's history is appended exactly once, only on success (no duplicate turns on retry).
2. A crashed run is retried after its lease expires; after `RUN_MAX_ATTEMPTS` it fails visibly
   (`architecture.md` §6).
3. Images and PDFs are not sent to the model again on every later turn: history holds
   placeholders, and `view_file` brings them back.
4. A handoff approval is pinned to a commit; changed files make it stale.
5. A daily handoff limit stops runaway loops and tells the owner.
6. Replies longer than `max_reply_chars` are truncated with a pointer to the files.
7. Bots never start another bot's work themselves; only an approval or the budgeted discussion
   does.

### End to end (Playwright)

`e2e/journey-first-use.spec.ts` follows J1 from `requirements/product-brief.md`, then continues:

1. create skill → create bot BA with it → create conversation;
2. drag BA from the header into the conversation → choose "Full history";
3. `@` shows only BA → send → reply streams → chip `write-user-stories v1` visible → the bar 2
   row shows the fake auto title (D46);
4. add Designer with the add slot (+) in the conversation header → enable discussion with limit 2 → bots stop after 2 turns with
   the notice;
5. Stop button during a run → message shows "Stopped";
6. edit the first message → ‹ 2/2 › appears → switch back to ‹ 1/2 ›;
7. edit the skill → v2 → BA still shows v1 on the next reply → upgrade → v2 chip;
8. delete BA → its messages are grey;
9. reload the page → identical state.

Until conversations exist (M3), the run does step 1 without the conversation, then a Clone of BA
with the other fake model, then the J4 upgrade: edit the skill → v2 → Skip on the upgrade card →
BA's Skills tab shows "v2 available" → Upgrade (M2-bots.md Tests).

`e2e/first-open.spec.ts`: a fresh database with no key shows the Get started checklist with
the key step open; with the fake model's key it ticks; "Load the examples" ticks two steps and
is safe to press twice. `e2e/reopen.spec.ts`: open a conversation, type a draft, reload at `/`
→ the same conversation with the draft; a link to another conversation wins; unread messages
open at the "New" divider.

Each slice's brief lists which of these steps must pass by its end.

**Shared data.** All test files share one server and one database, and they run at the same
time. A test that reads data that other files change (every bot, the pins) gets the tag
`@alone`. The `alone` project of `playwright.config.ts` runs those tests after all the others
end, one at a time. A test that reads only what it made needs no tag; a route can filter a
shared list down to the test's own rows (owner, 2026-11-08, DQ-126). The `alone` project
depends on the other one, so a run of one tagged file also runs every other test: while you
build, add `--no-deps`. If a `shared` test fails, the `alone` tests do not run, and the report
lists them as "did not run".

**Held requests.** A handler that calls `route.fetch()` fails if the test ends during that call,
and the error is not part of any test. A live event can start a read again at any time: a
`reset` event refreshes all reads (`frontend/src/lib/realtime/reducer.ts:46`). So a test whose
handler calls `route.fetch()` for a read ends with `page.unrouteAll({ behavior: "ignoreErrors" })`
after its checks. A handler for one save needs no `unrouteAll` if the checks wait for its
answer. If the last checks need the answers of held requests, the test waits for those handlers
first (DQ-116).

### Edge cases each slice tests

The normal path of an acceptance criterion is not enough. For each screen or flow it builds,
a slice tests these cases where they apply. The test strategy names them before the code
([test strategy](workflows/planning.md#test-strategy-before-code)), and the spec walk checks them again
([implementation self-check](workflows/implementation.md#self-check)):

| Case | Example |
| --- | --- |
| The same data changes in another tab | An unsaved edit stays and the conflict shows |
| The same action twice | A second Clone gets the next free slug |
| A request fails | The error state shows, not Page not found or an empty list |
| Keyboard only | Every tooltip, menu and dialog opens and closes from the keyboard |
| Leaving with unsaved work | Every way out asks first, including moves inside one path |
| Moving through the app, not only reloads | A test that reloads can hide a cache bug |
| Leaving and coming back | A form that fills once shows the data as it is now, not the cached data ([pitfall](frontend-conventions.md#5-known-pitfalls)) |
| An answer comes late | A save or toggle answer that comes after a newer change, a Discard or leaving the page does not undo it |
| A value changes and changes back | On, then off in another tab: the page cannot tell from the value alone that it changed |

For each changed screen, the PR names a test for each row of this table, or says why the row does not apply ([PR template](../.github/pull_request_template.md)). A rule with no check did not stop DQ-085 (owner, 2026-11-06).

**State table cells.** A screen with a state table ([state table](workflows/planning.md#state-table-for-stateful-screens)) tests its pure
state module (`frontend-conventions.md` §1): one unit test per cell of the table. It also runs
every order of a small set of events on the module (for example Save sent, its answer, an
event with a newer `row_version`, Discard, typing) and checks the same invariants after each
order: an edit the owner dropped never comes back, an older answer never replaces a newer
value, and Save is off while a conflict shows. These tests are fast, so every order is cheap;
the component tests then cover the wiring and a few chosen orders.

### Request order and list states

For every request on a changed screen with locks, live events or late answers, test these six cases.
Hold and release answers to force the order, including requests away from a reported finding.
Apply the [failure scope](workflows/merge-bar.md#failure-scope) and the
[state and order principle](../.agents/skills/principle-state-and-order/SKILL.md).

| Case | Required check |
| --- | --- |
| The answer arrives late | It writes only the fields its request owns |
| The caller left the tab or page | The request's checks still hold after the component is gone |
| A newer request of the same kind starts | The older answer cannot undo the newer work |
| A list load or live event arrives between request and answer | The answer still applies only to valid state |
| The refresh after a change is slow or fails | Controls show the true pending or error state |
| Another request on the same screen also waits | Each answer ends only its own work; two refusals in either order restore the server value |

Every query read on a changed screen needs tests for loading, error and empty states
(`requirements/README.md`). Hold the load or fail it to reach these states.
A `data ?? []` fallback must not turn a failed load into an empty result.

### Fast loop while building

A full gate run is slow, mostly because Playwright starts two backends and builds the frontend.
While fixing, run only what the change touches, and run the full suite once at the end
([implementation self-check](workflows/implementation.md#self-check)):

| To run | Command |
| --- | --- |
| One Vitest file | `pnpm exec vitest run <path>` |
| Some end-to-end tests | `pnpm e2e -g "<test title>"` |
| The end-to-end servers, kept running | `pnpm e2e:serve` in a second terminal |

A local `pnpm e2e` uses 4 workers (`frontend/playwright.config.ts`); `--workers=<n>` changes it for
one run. CI uses half of its cores. On a 16-thread laptop, 8 workers finished no sooner than 4 and
made J1 take twice as long, so J1 passed its 30 s limit when the machine was busy.

When `pnpm e2e:serve` runs, `pnpm e2e` reuses its servers instead of starting new ones
(`reuseExistingServer`, local only; CI always starts fresh servers). The tests write into the
server they use, so `pnpm e2e` reuses only the servers of a `pnpm e2e:serve` of the same checkout
that still runs: the script writes its process id to `.e2e-serve`, and the Playwright config
checks it. The script writes that file only after each of its own servers has printed its
`listening` line, which comes after the bind, and removes it first when it stops. So wait for
`e2e:serve: ready` before you run `pnpm e2e`. A server that does not get its port or does not
report in time (the config's `timeout`) stops the script. Without that file, `pnpm e2e` starts its
own servers and waits for each one's `listening` line, at `LOG_LEVEL=info`
(`scripts/lib/e2e-server-ready.ts`). It does not wait for an answer on the port, because Playwright
takes any answer as "up" and does not notice when its own server then fails. So any other server on
ports 8100 or 8101 (one left by an old run, another checkout's, or the real app) makes its own
server fail with `EADDRINUSE`, and Playwright stops with "was not able to start": no test runs. For
port 8100 this comes after the frontend build. Stop that server, then run again. So before you test
old code in a `git worktree` ([evidence rules](#5-evidence-in-prs)), ports 8100 and 8101 must be free. The servers keep one
database until you stop the script, so a test that needs a fresh database fails on the second
run: restart the script. The backend serves the frontend build from disk, so after a frontend
change run `pnpm build` before `pnpm e2e`; after a backend change, restart the script.
Each `pnpm e2e` and `pnpm e2e:serve` makes its data folder in the system temp folder (`cty1ng-e2e-*`)
and removes it when it ends, after its servers have stopped, also after a failed run. A hard kill
(SIGKILL) leaves the folder behind.
Each server runs as its own process group. When the script stops (Ctrl+C, SIGTERM, SIGHUP from a
closed terminal, or an error that nothing catches, such as a line printed after the terminal that
read it is gone), it stops every process in each group and waits until they have stopped, so no old
server stays on the ports. A group that is still running after `E2E_SERVE_STOP_MS` (default
10000 ms) is killed. A hard kill of the script (SIGKILL) cannot be caught: its servers stay on the
ports until you stop them. SIGHUP stops it also when it runs under `nohup`. `scripts/e2e-serve.test.ts` runs the script with fixture servers on free
ports (`E2E_SERVE_SERVERS`), not on 8100 and 8101.

### Test helpers

| Helper | File | Use |
| --- | --- | --- |
| `renderApp(path)` | `frontend/test/render-app.tsx` | Component tests on the real app: routes, shell and providers on an in-memory address. Returns the Testing Library view and the router. Queries do not retry, so a failed request shows its error state at once. |
| `fakeApi(routes)`, `heldAnswer()` | `frontend/test/fake-api.ts` | Component tests: the fake network. A route is `"METHOD /path"` and answers a status and a body; `heldAnswer()` keeps a request open until the test answers it, for order cases. Its `answer` waits until the query client has no running read or write, with its retries, and then one more timer step, so a check that something did not happen is real (DQ-110). A read that another held answer keeps open ends this wait at a limit of 500 ms. A test that makes its own `QueryClient` calls `watchQueryClient`. A success answer that the generated response schema refuses fails the test at `restore()`, so a wrong shape never turns a success test into a test of the failure path (lesson `fake-answers-match-the-api.md`). |
| `pressKey(target, init)`, `pressKeyNow(target, init)` | `frontend/test/press-key.ts` | Component tests: a keydown with the event order of a browser, outside `act()`. React finishes its work before the event reaches `document`. Use it when a key press opens or closes something. It does not need focus on the target, it sends no keyup, and it is a repeat only if `init` asks. So test focus in Playwright. `pressKey` then waits 50 ms. `pressKeyNow` does not wait, so no timer runs before the next press: two of them in a row are keys that the browser held while the page handled the first one. |
| `watchCsp(page)` | `frontend/test/e2e/csp.ts` | End-to-end tests: collects every CSP violation of a page; assert that the list is empty. |
| `readZip(buffer)` | `frontend/test/e2e/zip.ts` | End-to-end tests: the files of a downloaded zip (the skill export), by name. |
| `watchRequests(page)`, `pageIsQuiet(page)` | `frontend/test/e2e/quiet.ts` | End-to-end tests: before a check that something did not happen, wait until the page has no open request and starts none for some turns of its event loop (not a fixed time). Call `watchRequests` before the page loads. A retry delay has no open request, so wait for the count of retries first. |
| `fastestRun(work, limitMs)`, `fastestRunAsync(work, limitMs)` | `backend/test/timed.ts` | Backend and script tests: the time in ms of the fastest of up to 3 runs of `work` (the second form awaits a promise). It stops at the first run under `limitMs`. The test asserts on the number: `expect(fastest, "label").toBeLessThan(limitMs)`. See "Timed tests" below. |

**Loops on microtasks.** A loop that awaits only resolved promises (a reader that returns
`Promise.resolve`) never lets a timer run, so Vitest's own timeout cannot stop it and the test
worker hangs. A test for "this waits" bounds the work instead: wrap the read with a counter that
throws after a small number of calls, then check that a zero-delay timer runs
(`backend/src/core/events/hub.test.ts`).

**Fake secrets.** Test code never holds text with the full shape of a real credential: GitHub
secret scanning reports it (`security.md` §2.11). A test of the likely-secret guard (D39) builds
the value at run time, for example `["sk", "proj", "abcdefghijklmnop1234"].join("-")`, or uses
a short value that the guard catches and a scanner does not (lesson
`no-real-looking-secrets-in-tests.md`).

**Timed tests** (owner, 2026-11-18, q5 Q5 A). A test that checks that work is fast (so that a
catastrophic regular expression or a quadratic loop is caught) times it with `fastestRun` or
`fastestRunAsync` of `backend/test/timed.ts`, never with one run and `performance.now`. One slow run
on a busy machine fails such a test with nothing wrong: it happened three times in the guard tests
(DQ-044, item 72, DQ-455). The helper takes the fastest of up to 3 runs, and stops at the first run
under the limit. Work that is slow on every run is still over the limit. Rules for a timed test:

- The assertion stays in the test: `expect(fastest, "label").toBeLessThan(limitMs)`. The test
  holds the limit in one constant and gives it to the helper and to the assertion: a helper limit
  above the assertion's limit would stop at a run that the assertion refuses. The label names the
  case. When the test has a claim in a break list, the label is unique in the file (the list needs
  the assertion text exactly once).
- `work` gives the same result on each run and changes no state that the next run reads. A
  request that the server refuses before any write is fine, and the test checks the state after the
  runs (`backend/test/api/bots.test.ts`, the 1 MB PATCH: the bot keeps its text and `row_version`;
  a row in another table is not checked). Work that writes needs fresh state for each run, or it
  does not use the helper.
- A correctness check can be inside `work`: an error is not retried, so it fails the test at once.
- The limit has a measured margin in a comment: the time alone, and under load (24 busy processes),
  as the guard tests have.
- `pnpm lint` fails a test file that reads `performance.now` (`no-restricted-properties` in
  `eslint.config.js`): in `backend/` and `scripts/` (tests, and the fixtures of `scripts/fixtures/`)
  the message names the helper; in `frontend/` and `shared/` it says to add a helper for that
  package first, because they may not import `backend/`. Not seen by the rule: other clocks
  (`Date.now()`, `process.hrtime`, `new Date().getTime()`), `performance.mark()` and `measure()`,
  `globalThis.performance.now()`, an alias or an import of `performance` under another name, and a
  key in a variable (`performance[key]()`).
- Not claimed: a scan that is slow only in its first run (for example a regular expression that V8
  interprets once and then compiles) passes, because the fastest run is the one that counts.

Each failure path of a check test has its own message, so that a red run names the path that failed (owner, 2026-11-19, #135 page Q5 A).

### Themes (D30)

From M0, per `design/themes.md` §5: a token contrast test (WCAG AA), axe checks in every theme
and mode, Playwright visual snapshots of the key screens per theme and mode, and a
theme-switch leak test.

## 4. CI gates

If a required check is red on `main`, fix `main` first: no slice merges onto a red `main`.

All must be green to merge: ESLint (including the security rules in `security.md` §2.8 and the rule for
timed tests, [§3](#test-helpers); a warning fails it too: `--max-warnings 0`),
Prettier, `tsc`, dependency-cruiser import rules (D35), Vitest, `db:check` (Drizzle schema matches the migrations, and the migration SQL builds that schema, so a hand edit that changes the schema of a migration fails; not checked: a data statement that changes no schema, and the order of the columns), Playwright (a test that passes only on its second try fails the job:
`failOnFlakyTests`), generated-client freshness, event-type list match,
`check:index` (folder indexes complete, `architecture.md` §4.2), `check:status` (see below), `records:counts` (the Audit row of `delivery-quality.md` §2 and the count cells of
each `Ledger` row of its register are what the ledger rows give; the ledger tables are whole, each
row has the cells of its header, each id has one row, and each row from DQ-853 on that is not
`withdrawn` holds its `Same cause` answer: its search pattern finds each id that it cites, and a yes
names its §9 step; [pull-request.md](workflows/pull-request.md#one-home-for-each-fact)), the bundle budget
(`pnpm build`, then `pnpm check:bundle`), the static rules of the PR's break list
(`check:breaks static`, [§5](#5-evidence-in-prs)), CodeQL (`security.md` §2.11). PRs touching security-sensitive paths also run the automated security review when it is on;
it is off for now (`security.md` §2.11).

`pnpm check:status` rejects typed measures in `docs/status.md` and `docs/follow-ups.md`.
The units and patterns are in `scripts/lib/check-status.ts`. The check counts words in the whole
`docs/status.md` file by splitting it on whitespace and counting the nonempty parts. It fails above
`STATUS_MD_WORD_LIMIT` (default 2000). An override must be a positive whole number.

`pnpm check:pr-body` runs in its own workflow when a PR to `main` is opened, edited, pushed or reopened (not for Dependabot PRs). It checks the `Defect and review fixes` table of the description (the table form that the register gives the PR, and each answer as `records:counts` checks a ledger row), a gate line if there is one (its commit is the PR head), and that the description names, in a line that starts with "Homes:", each ledger row, open or partial at the base or at the head, whose home is "the next PR that changes" a file of the PR. GitHub does not block a merge on it, as for `check:breaks static`: the person who merges checks it. Not checked: the choice of the search words, the truth of the text, that the gates ran, a PR with a conflict (GitHub starts no run), and a PR that changes the check itself.

`pnpm audit --audit-level high` also runs on each PR (`security.md` §2.11). A red `audit` check
is a signal (owner, 2026-11-12). The first PR that shows it adds a row to `docs/follow-ups.md`,
and a separate PR fixes it. One case stops a merge: if a PR changes
`pnpm-lock.yaml` and its `audit` check is red while `main` is green, that PR does not merge
until the check is green.

GitHub requires nine checks before a merge into `main` (ruleset "Protected main"; owner,
2026-11-12): `lint`, `typecheck`, `test`, `check:index`, `check:events`, `db:check`,
`gen:api fresh`, `build + check:bundle` and `e2e`. The check `audit` is not one of them: the
rule above is for the person who merges. The check `check:breaks static` is not one of them either:
the owner chose to keep it optional (2026-11-18, q4 Q2 B); the person who merges checks it before each merge. The same ruleset has its own rules for CodeQL alerts, code quality, test coverage
and open review threads. A branch does not have to be up to date with `main` before its merge.

## 5. Evidence in PRs

Apply the [prove tests work principle](../.agents/skills/principle-prove-tests-work/SKILL.md).
The PR maps each acceptance criterion to a test and its observable assertion or expected state.
Use a screenshot for purely visual criteria; Playwright stores these in `frontend/test/e2e/<spec>.spec.ts-snapshots/`.
"Tested manually" alone is not evidence.

Each claim about behaviour or a number in a PR body or an owner question needs a real run: a command, a test or a probe on the named revision. This includes claims about what `main` does. If you did not run it, write "not run" or "from reading the code". A claim about an owner decision links to its record (owner, 2026-11-06). Before each push, check all the records this way ([the records check](workflows/pull-request.md#before-each-push-check-the-records)).

Record the tested revision, expected failure and result. Test first normally supplies the failure evidence.
If a bug-fix test was written later, copy it into an isolated checkout of the code before the fix.
Use a `git worktree`; do not stash the fix (owner, 2026-10-31).
For other late tests, remove the required behaviour in the isolated checkout.
Stop every other end-to-end server first and check ports 8100 and 8101, as described in
[the fast loop](#fast-loop-while-building). Observe failure for the expected reason.

**Each claimed step fails alone.** When a PR says that a test proves several steps (pages,
tabs, saves), each step must fail on the old code by itself. A test stops at its first failure,
so a step after it proves nothing. Give each step its own test, and start the cause of the bug
(for example the `offline` event) just before that step. The PR lists each claimed step with
its result on the old code. A step that passes on the old code is not a claim: the PR names it
and gives the reason, such as "reads no new data" (owner, 2026-11-08, DQ-117).

**Break lists (owner, 2026-11-09; a list for each PR that changes a test: owner, 2026-11-18,
q5 Q1 A).** A break list makes break evidence repeatable. Breaks are needed only for these tests:

- tests added after the code that they check (an audit, or a bug fix whose test came later);
- security tests;
- order and race tests.

For other work, test first: the PR records the red run of each new test on the code before the
change. A reviewer can ask for a break of any claim that they doubt, and it goes into the list.

Each PR that adds or changes a test has `scripts/breaks/pr-<n>.json`. Each such test (step 3
below says how the tools find them) is a claim with breaks, or an entry of `exempt` with its
reason. A PR whose tests all have a red run writes only exemptions:

```json
{
  "claims": [],
  "exempt": [
    {
      "file": "backend/test/api/bots.test.ts",
      "name": "names one unknown key in field and message",
      "reason": "test first: red run in the PR"
    }
  ]
}
```

The reason is not empty or only spaces. An exemption is the author's decision, and the reviewer reads each one:
a test of the three cases above needs a claim with breaks, and its exemption is wrong whatever its
reason.
Claim no more than the breaks prove: a test name or a PR line that claims a step needs that
step's own break. **One claim per test name** (owner, 2026-11-09): a name with "and" gets a break
for each part, or it becomes two tests. A check that a test makes but its name does not claim
is fine.

`scripts/breaks/pr-<n>.json` gives each claim an id, its test, the text of the assertion that
must fail, and one or more breaks of the code. The assertion is in the test itself, not in a
shared helper, so each claim fails at its own line. `pnpm check:breaks <list>` runs the list
([check-breaks.ts](../scripts/check-breaks.ts)):

1. It copies HEAD and the local changes to a temporary folder with its own install. The
   checkout does not change, and e2e tests use the copy's own build and servers. When it applies
   the changes, git does not look for a repository above the temporary folder (a folder path with
   `:` is the exception: git cannot take it as its limit). Before the install, the runner stops
   with the file names if a changed or new file in the copy differs from the checkout.
2. It refuses a list with a missing link: a claim with no break, a test file or assertion text
   that is not there exactly once, an assertion outside the named test, or a break that edits a
   test or a test helper (a `test/` folder, `*.test.*`, `*.spec.*`) instead of the code.
3. It refuses a list that misses a test of the PR: each test that the PR adds or changes since its
   base (`git merge-base HEAD origin/main`, or `--base`) needs a claim, or an entry in `exempt`
   with its reason. With `--only`, the list runs in part, and this check does not run. A test
   counts when a line that the PR adds or changes is inside its call (`it`, `test`, with the
   modifiers `only`, `skip`, `concurrent`, `fails`, `fixme`, `slow`, and `it.each(rows)(...)`) in a
   file named `*.test.*` or `*.spec.*`; each test of a new file counts, but a file that git sees as
   renamed marks only its changed lines. A change outside the test calls (a `describe` line, a
   `beforeEach`, a helper or a fixture, a file with another name) marks no test. In `exempt`,
   `name` is the name as written, with `%s` for `it.each`. Two known gaps (DQ-161; the plan of #107
   changes this reader for the runner, not yet for the CI job): lines that the PR only removes mark
   the line before them, so a test that ends just above a removed test counts too (an exemption
   names it); and a test whose name is not a plain string (a template with `${…}`, a variable) is
   not read.
4. Each test must pass with no break first.
5. Each break runs alone. First, `tsc` must compile each project of the package of the broken
   file (an unused variable is allowed). The frontend has two: its `tsconfig.json` only points
   at one config for the browser code and one for the tests, and the runner compiles both. A
   break that does not compile is `INVALID`, and its test does not run. A broken TypeScript file
   that no project reads is also `INVALID`: a compile that did not read the file is no check.
   Then the test runs. A failure at another line, a test timeout, no result (a server failure),
   or a failure whose innermost place outside the libraries is the broken code is `INVALID`.
   A new error line in the printed output that names the broken file also makes the break
   `INVALID`: it comes from a throw while a page loads or renders, or from an import that does
   not resolve. Otherwise a failure at the line of the assertion text is `caught`.
6. The report names the commit, a hash of the local changes, the base, each command and each
   result, with the first line of the failure message of each caught break.

**The CI job `check:breaks static` (owner, 2026-11-18, DQ-517 D and DQ-448 B).** On each PR,
it runs `pnpm check:breaks:static scripts/breaks/pr-<n>.json --base HEAD^1`
([check-breaks-static.ts](../scripts/check-breaks-static.ts)) on the merge commit of the PR. It
applies the rules of steps 2 and 3 with the same code as the runner, and a cheap compile check:
for each break of a TypeScript file, the errors of the broken file in each project of step 5.
It needs no app and no copy, and runs no test. A PR with no list passes only when it adds or
changes no test; else the job reads the missing list as empty and names each test that has no
claim and no exemption. The job checks that each test has a line and that each reason is not
empty; it cannot tell if a reason is true. Not checked here: that a break is caught
(only `pnpm check:breaks` shows it), an error that a break causes in another file, and the lists
of earlier PRs.

**What `caught` proves (owner, 2026-11-09, DQ-168).** The compile check of the project passed,
the run printed no new error that names the broken file, and the test failed at the assertion
line. It does not prove why the assertion failed. An error that the app catches can reach the
same line with nothing printed: a `.catch` that shows another state, a query callback, or a
backend 500. For an e2e test, the runner also does not see errors in the browser page. So the
proof of each claim is the reviewer's check of each catch, in the frontend and the backend:

- The reviewer compares the edit of the break, the claim and the failure message. For example,
  "expected 500 to be 422" does not prove that a removed check let the request through: the
  request may have failed earlier. "Unable to find an element" needs a look at the state that
  the page reached.
- When the first line of the message does not show the broken behaviour, the reviewer applies
  the break by hand in an own copy, runs the command from the report, reads its full output,
  and then undoes the break. `--only` does not help here: it prints the same first line. A
  claim whose evidence stays unclear does not count.
- A break changes a value or a branch. It does not throw.

The list proves only the claims that someone wrote down; the reviewer still checks that it has
every claim of the PR. A list is evidence for its review. After the merge, nobody runs it again.
`scripts/fixtures/break-runner-trial.json` holds breaks that the runner must not count, to check
the runner itself.

The incidents behind these rules remain in
[prove-the-test-fails-first.md](lessons-learned/prove-the-test-fails-first.md) and
[check-every-order-before-the-push.md](lessons-learned/check-every-order-before-the-push.md).
