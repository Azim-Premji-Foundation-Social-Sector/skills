# Release Notes

All notable changes to the team Claude Code skills. Newest first.
Version numbers follow [Semantic Versioning](https://semver.org); the current version lives in
`.claude-plugin/plugin.json`.

**To get the latest version:** `bash ~/claude-skills/install.sh`
(first install: see the [README](README.md#install-for-teammates)).

---

## v1.11.0 (2027-01-01)

### Features
- **`pr` is now a team skill with a professional format.** PR descriptions use five plain
  headings: **Why**, **What changed**, **How to test**, **Risk and rollback** and
  **Deployment notes**, replacing Summary / Evidence / "Merge Danger" (door, blast radius).
  - **How to test** asks for steps a reviewer can follow plus real evidence (test command and
    result, before/after screenshots, permission results for full-access and restricted users),
    and for what wasn't tested. "Tested locally" alone isn't enough.
  - **Risk and rollback** uses a Low / Medium / High table and says how to undo the change,
    including the recovery path when a patch rewrote data.
  - **Deployment notes** lists Frappe steps in order (check branches, migrate and the patches it
    runs, `bench build`, restart, clear cache, settings) or "None."
  - The title follows the commit style: `type(scope): summary`, at most 72 characters.
  - The visuals menu (pseudocode, call trees, file trees, diffs, Mermaid) moved to
    `references/visuals.md`; `references/example.md` is a complete example.
- Adapted from Matt Pocock's `pr` skill (MIT): `LICENSE.md` is kept and `CREDITS.md` says what
  changed. `VERSION.md` and `agents/openai.yaml` (upstream-only) are removed, so it's now
  edited like any team skill.

### Bug Fixes
- None.

### Upgrade notes
- Run `bash ~/claude-skills/install.sh`. `/pr` keeps its name; new PRs come out in the new
  format. Existing PR descriptions don't need to change.

---

## v1.10.0 (2027-01-01)

### Features
- **New skill: `performance`**, by Addy Osmani. Makes web pages load and respond faster, and
  measures first: a browser trace, Lighthouse or real-user data, with before/after numbers.
  Without a running page it labels findings as guesses to verify. Covers loading order, JS
  bundle size, images, fonts, caching, layout thrashing, long lists and third-party scripts.
- **New skill: `core-web-vitals`**, by Addy Osmani. Fixes Google's three page-experience scores:
  LCP (loading), INP (response to clicks and taps) and CLS (content jumping), with a guide for
  each.
- Both are copied unchanged from `addyosmani/web-quality-skills@afa8da9` (MIT), with
  `LICENSE.md` and a `VERSION.md` showing how to update them.
- **New upstream skill: `frappe-code-review`**, Frappe's official review checklist:
  correctness, security, performance (response-time targets, indexes in code, caching, no DB
  calls in loops), concurrency, API compatibility and tests. The installer downloads it from
  `frappe/skills@d213dce`, the same commit as `frappe-app-dev`; that repo has no licence, so
  it isn't copied here.
- **`vue-architecture` §9 Performance** (new): measure first; load heavy widgets with
  `defineAsyncComponent`; page and filter on the server; no per-row requests; `shallowRef` /
  `markRaw` for big data and chart objects; stable `:key`; virtualise only when paging isn't
  possible; clean up listeners. The old §9 and §10 are now §10 and §11.
- **`frappe-backend` §3**: indexes in code, aggregate in SQL, `get_value` over `get_doc`,
  `frappe.utils.caching` decorators, and a pointer to `frappe-code-review` §3. One new
  review-checklist line for indexes.

### Bug Fixes
- None.

### Implementation
- Checked on Vue 3.5: `<component :is="() => import('./X.vue')">` (in the upstream
  `core-web-vitals` Vue example) renders the text `[object Promise]`, while
  `defineAsyncComponent` renders the component. Noted in `core-web-vitals/VERSION.md`; the
  correct pattern is in `vue-architecture` §9.
- Index and cache APIs named in `frappe-backend` exist on Frappe 15.117 and 16.65.

### Upgrade notes
- Run `bash ~/claude-skills/install.sh`. You'll see `installed performance`,
  `installed core-web-vitals` and `installed frappe-code-review (upstream …)`.
- The performance skills work best when Claude can record a browser trace with the
  Chrome DevTools MCP server. It's optional: without it they use Lighthouse or PageSpeed
  Insights, or static inspection.

---

## v1.9.0 (2026-12-31)

### Features
- **New skill: `frappe-backend`**. The team's rules for production Frappe Python code, so every
  teammate's Claude follows them, not only those who have them in a personal `CLAUDE.md`:
  - **Permissions:** access comes from Role Permissions, User Permissions and permission hooks.
    Roles are hardcoded only for safety guards, security boundaries (portal vs staff, own
    records only), workflow roles and shipped defaults, each with a comment.
  - **Whitelisted methods:** check permission first, validate every argument, POST for writes,
    allow-listed fields only, `allow_guest` only with `@rate_limit`.
  - **Queries:** `get_list` for user-facing reads, parameters only, allow-listed sort fields,
    no N+1, the v16 aggregate syntax.
  - **Business rules** in controllers / `doc_events`; when `ignore_permissions`, `commit()` and
    `enqueue` are allowed.
  - **Schema and migrate:** bump `modified` on hand-edited JSON, rename patches, idempotent
    patches in the right `patches.txt` section, check app branches before migrate (a missing
    DocType gets deleted with its data).
  - **Server Scripts**, docs in `spec/` (including where `GLOSSARY.md` and ADRs go), tests with
    a full-access and a restricted user, and no writes to live sites.
  - **v15 vs v16:** a `has_permission` hook that returns `None` means "no opinion" on v15 but
    **deny** on v16. The skill says to always return `True` or `False`.
- Templates: `api.py` (read, list, POST update, rate-limited guest form), `permissions.py`
  (own-records-only hooks), `patch.py` (idempotent backfill) and `test_api.py` (permission tests
  that work on v15 and v16), plus a backend review checklist.
- `vue-architecture` §7 now points to `frappe-backend` for the full backend rules.

### Implementation
- Templates were run against local Frappe 15.117 and 16.65 sites (on the core `ToDo` DocType,
  everything rolled back): 29 checks each, covering permission refusals, allowlists, POST-only
  registration, escaped SQL from the query hook, the `None` behaviour of `has_permission` on
  each version, running the patch twice, and the test template's own 5 tests.
- CI also compiles `frappe-backend/templates/*.py`.

### Upgrade notes
- Run `bash ~/claude-skills/install.sh`. You'll see `installed frappe-backend`.

---

## v1.8.0 (2026-12-30)

### Features
- **New skill: `codebase-design`**, by Matt Pocock. A shared vocabulary for designing *deep
  modules* (lots of behaviour behind a small interface): module, interface, depth, seam,
  adapter, leverage, locality, plus the deletion test, how to deepen code given its
  dependencies (in-process, local stand-in, ports & adapters, mock), and a "design it twice"
  pattern that compares several interface designs. Claude uses it when you design or
  restructure a module.
- **New skill: `improve-codebase-architecture`**, by Matt Pocock. Type
  `/improve-codebase-architecture` (Claude never starts it by itself). It looks at the parts of
  the code that change most, finds shallow modules, and writes a visual HTML report of
  refactor candidates to your temp folder (nothing is added to the repo). Then it works through
  the one you pick with you.
- **New skill: `grilling`**, by Matt Pocock. Say "grill me" about a plan or decision: Claude
  asks numbered rounds of questions, each with its recommended answer, and looks up facts
  itself instead of asking you, until every decision is settled.
- **New skill: `domain-modeling`**, by Matt Pocock. While you design, Claude challenges fuzzy
  terms and keeps the project's `GLOSSARY.md` and decision records (`docs/adr/`) up to date,
  creating them only when there's something to write.
- All four are copied unchanged from `mattpocock/skills@558baad` (MIT), with `LICENSE.md` and
  a `VERSION.md` showing how to update them. `improve-codebase-architecture` uses the other
  three.

### Bug Fixes
- None.

### Upgrade notes
- Run `bash ~/claude-skills/install.sh`. You'll see `installed` lines for `codebase-design`,
  `domain-modeling`, `grilling` and `improve-codebase-architecture`.
- If you already have any of these four in `~/.claude/skills` (for example `grilling` from
  Matt Pocock's setup, or an `npx skills` link), the installer replaces it with the team copy.
  An `npx skills` link's target in `~/.agents/skills` isn't changed.

---

## v1.7.0 (2026-12-22)

### Features
- **New skill: `form-design`**. It sets how every data-entry form looks and behaves, taken from
  the CLAT admission portal's application form:
  - **Layout:** one card per page (`p-4 sm:p-6`, `max-w-4xl`), titled sections with a hairline
    between them, a two-column grid (`gap-x-10 gap-y-6`) that drops to one column on phones, and
    wide fields spanning both columns.
  - **Type:** field labels 14px semibold, hints under fields 12px grey, section headings 18px
    bold. Inputs are 16px on touch screens, so iOS doesn't zoom in.
  - **Frozen fields:** frappe-ui's grey disabled look, a hint saying where the value comes from,
    and a "Request a change" link. They're never sent back, and the server ignores them.
  - **Page length:** at most about 6 sections or 35 fields per page; longer forms become steps.
  - **Save draft:** sits beside Submit, has no required checks and always saves.
  - **Declarations:** Submit is refused until every declaration is ticked, in the browser and
    on the server (`check_submission()`, called from the controller).
  - **Errors:** after a failed Submit, an error summary at the top of the card takes focus. It
    lists every problem in form order as a link to its field, and shrinks as problems are fixed.
  - **Industry standards:** `references/industry-standards.md` collects rules from GOV.UK, WCAG
    2.2 AA, NN/g and Baymard, with the reason for each. It covers `autocomplete` on personal
    fields, text + `inputmode` instead of `type="number"` for IDs and phones, never blocking
    paste, no Reset button, keyboard-only use, "Step N of M", a review page before a legal or
    money submit, and a confirmation with a reference number.
- Templates: `form.css`, `FormSection.vue`, `FormField.vue`, `DeclarationList.vue`,
  `formValidation.js`, `form.service.js`, `ApplicationFormPage.vue` and `form_api.py`, plus a
  form review checklist.

### Implementation
- The test app builds the form templates and has 7 new unit tests for `formValidation.js`. It
  also has 32 new Playwright checks: label, hint and heading sizes, frozen fields, the
  two-column and one-column grid, `autocomplete` attributes, the error summary (order, focus,
  links, shrinking) and `aria-invalid`, Save draft with an incomplete form, empty Submit blocked,
  declarations blocking Submit, read-only after Submit, and 16px inputs on touch screens. The
  declaration checks were verified both ways: they fail when the declaration rule is removed.
- The mock backend answers `get_form`, `save_draft` and `submit_form`. Like `form_api.py`, it
  ignores frozen fields and refuses a submit without the declarations.
- The e2e "no console warnings" check ignores two warnings that frappe-ui 1.2.0's own
  `dialog.confirm` prints (a reactive component, and a missing dialog Description). Any other
  warning still fails.
- CI also compiles `form-design/templates/form_api.py`.

### Upgrade notes
- Run `bash ~/claude-skills/install.sh`. You'll see `installed form-design`.

---

## v1.6.0 (2026-12-03)

### Features
- **New skill: `mobile-native`**, by Emil Kowalski. It's the small CSS and meta-tag fixes that
  make a web app feel installed on a phone instead of like a website: sticky hover states, tap
  highlight flashes, the `100vh` bug, inputs that zoom the page, laggy taps, pull-to-refresh
  hijacking scroll, content under the notch, long-press selecting button text, carousels, and
  status-bar colour, plus testing on real hardware. Claude uses it when building or reviewing
  mobile web apps and PWAs (for example the Vue portals). It's copied unchanged from
  `emilkowalski/skills@f2a50de` (MIT), with `LICENSE.md` and a `VERSION.md` showing how to
  update it.

### Bug Fixes
- None. A new installer test confirms a case that already worked (see below).

### Implementation
- New installer test: when a skill was installed with `npx skills` (a symlink from
  `~/.claude/skills` into `~/.agents/skills`), `install.sh` replaces only the link with the team
  copy and leaves the `npx` copy untouched. The test was checked both ways: it fails if the
  installer follows the link.
- The installer suite now has 31 checks.

### Upgrade notes
- Run `bash ~/claude-skills/install.sh`. You'll see `installed mobile-native`.
- If you installed `pr` or `mobile-native` with `npx skills`, the installer replaces those links
  with the team copies (same content). Your `~/.agents/skills` folder isn't changed.
- `mobile-native` mentions companion skills `animate` and `animate-expo`. They aren't included
  and aren't needed.

---

## v1.5.0 (2026-12-02)

### Features
- **New skill: `pr`**, by Matt Pocock ([AI Hero](https://www.aihero.dev/skills-pr)), for writing
  pull request bodies:
  - **Summary:** the smallest visual that makes the point, such as pseudocode, a call tree, a
    file tree, Mermaid or a shaped diff
  - **Evidence:** before and after, such as screenshots or the failing then passing test
  - **Merge Danger:** a one-way or two-way door, plus the blast radius

  It runs automatically when Claude writes a PR body, or on demand with `/pr`. It's copied
  unchanged from `mattpocock/skills@fe3b143` (MIT), with `LICENSE.md`, `CREDITS.md` and a
  `VERSION.md` showing how to update it.
- **CI on every push and pull request** (GitHub Actions), with four jobs: skills and manifests,
  installer behaviour, plugin validation, and Vue templates (build, unit and Playwright e2e).

### Bug Fixes
- `dashboard-guide` drilldown dialog had no accessible description, so screen readers got no
  context and the console warned on every open. frappe-ui 1.2.0's `Dialog` only renders
  `message` when there's no custom body. The template now uses `Dialog.Description` for the
  active filters, and `ui-design.md` documents the pitfall. Found by the new e2e test.

### Implementation
- `tests/check_skills.py` enforces:
  - frontmatter on line 1 (guards against the v1.2.0 blank-line bug)
  - `name` equal to the folder name, and team descriptions ≤ 200 characters
  - a `LICENSE.md` in every vendored skill
  - a valid manifest, a CHANGELOG entry for the version, and a valid upstream list
- `tests/test_install.sh` runs 27 installer checks, including the v1.3.2 self-restart
  regression.
- `tests/templates/` is a small app pinned to frappe-ui 1.2.0 + Vite 7. It copies in the
  current templates on every run, then builds them and runs unit and Playwright tests against
  a mock Frappe backend.
- Each regression test was checked both ways: it fails with its fix removed and passes with it.
- The repo was renamed to **`Tech4socialsector/skills`**. `install.sh`, the README and the
  plugin command now use the new URL. The local folder stays `~/claude-skills`, and old
  `claude-skills` URLs redirect for now.

### Upgrade notes
- Run `bash ~/claude-skills/install.sh`. You'll see `installed pr`.

---

## v1.4.1 (2026-11-26)

### Features
- **Upstream skills install as whole folders.** Skills from other repos now install with
  everything they need (`SKILL.md` plus `references/`, `scripts/`, …), not just `SKILL.md`.
  Multi-file skills from `frappe/skills`, such as `review-ui-states` (19 files) or `ship-it`
  (11 files), can now be added with one line.
- New `skills/README.md` lists every skill and where it comes from, so `frappe-app-dev` is
  visible on GitHub even though it's downloaded at install time.

### Bug Fixes
- Upstream skills with more than one file would have installed incomplete. Fixed by
  downloading the pinned folder instead of a single file.

### Implementation
- `upstream-skills.txt` has a clearer format:
  `<name> | <owner>/<repo> | <full commit SHA> | <folder path>`.
- The installer downloads one GitHub archive per repo and commit, and reuses it for every skill
  from that repo.

### Security
- Upstream entries are validated: full 40-character commit SHA only, safe skill and repo
  names, no `..` in paths. Malformed lines are skipped with a warning.
- An upstream skill can't overwrite a team skill with the same name.

### Upgrade notes
- Run `bash ~/claude-skills/install.sh`. Nothing else to do.

---

## v1.4.0 (2026-11-26)

### Features
- **One-line install**, now that the repo is public:
  `curl -fsSL https://raw.githubusercontent.com/Tech4socialsector/claude-skills/main/install.sh | bash`
  It clones into `~/claude-skills` the first time and updates it on later runs.
- `TARGET=…` installs into a single project's `.claude/skills` (for example for Claude Code
  on the web).

### Bug Fixes
- Downloads now time out (10 s to connect, 60–120 s total), so a stalled network can't hang the
  installer.

### Implementation
- **Flat repo layout:** skills moved from `plugins/team-vue/skills/` to `skills/`. Plugin
  manifests moved to the root `.claude-plugin/`, and the marketplace source is now `./`.
- Upstream skills moved out of `install.sh` into `upstream-skills.txt`.
- The version number lives only in `.claude-plugin/plugin.json`; `author` added.
- `claude plugin validate .` passes.

### Upgrade notes
- Teammates on the old layout: run `bash ~/claude-skills/install.sh` as usual. It pulls the
  new layout and restarts itself automatically (tested).

---

## v1.3.2 (2026-11-26)

### Bug Fixes
- After `git pull` replaced `install.sh`, bash kept running the **old** script, which could
  remove `frappe-app-dev`. The installer now restarts itself with the updated script after a
  pull.

### Upgrade notes
- Upgrading from v1.3.0 or older: run the installer twice the first time.

---

## v1.3.1 (2026-11-26)

### Features
- The repo is **public**: no GitHub account, login or invite needed to install.

### Implementation
- `frappe-app-dev` is downloaded at install time from `frappe/skills` (pinned to `d213dce`)
  instead of being copied into this repo, because that repo has no license.
- A failed download keeps the previously installed copy and never removes it.

### Documentation
- README: removed the GitHub login and access steps; added the "Upstream skills" section.

---

## v1.3.0 (2026-11-26)

### Features
- **New skill: `frappe-app-dev`**, Frappe's official skill for working in Frappe apps (code,
  migrate, tests, test sites with the Pilot CLI). On plain `bench`, read `pilot frappe` as
  `bench`.

---

## v1.2.0 (2026-11-26)

### Features
- **`dashboard-guide` rewritten** with a full UI-design guide
  (`references/ui-design.md`):
  - four-zone layout and KPI card anatomy
  - a chart-selection table
  - colour, number formatting and per-block states (loading, empty, error, partial)
  - filter bar, drilldown and responsive rules, accessibility
- **Dashboard templates** (Vue + frappe-ui 1.2.0 + Frappe):
  - `DashboardPage.vue`: a complete example page
  - `useDashboardFilters.js`: draft vs applied filters, dependent filters, chips
  - `dashboard.service.js`: frontend calls to the backend
  - `dashboard_api.py`: permission-aware KPIs, server-paged drilldowns, CSV export that
    blocks formula injection
- Expanded review checklist: UI design, responsive, accessibility and hand-over report.

### Bug Fixes
- `dashboard-guide` had a blank line before its frontmatter, so Claude couldn't read its name
  or description. Fixed.
- **Mobile overflow:** chart grid cells now use `min-w-0`, so the page no longer scrolls
  sideways after resizing from desktop to phone width.
- **`yarn dev` crash with frappe-ui 1.2.0** (`Could not resolve "#utils/debounce"` from
  `frappe-ui/charts`): documented the `optimizeDeps.exclude` fix in the `vue-architecture`
  scaffold guide.
- The backend template works on both **Frappe v15 and v16**. v16 needs dict syntax for
  aggregate fields; v15 needs the string form.

### Tested
- Filter logic: 8 of 8 unit tests pass.
- Browser: 13 of 13 checks pass with no console warnings (render, a single request per Apply,
  KPI drilldown, paging, Reset, 360 px layout).
- Query shapes checked read-only on Frappe v16.7.

---

## v1.1.0 (2026-11-20)

### Features
- **New skill: `dashboard-guide`**, the team's dashboard standards: filters, KPIs, tables,
  drilldowns, CSV export and a mandatory security review.
- **`install.sh`** installs or updates every skill into `~/.claude/skills` with one command:
  - pulls the latest version fast-forward only, and never overwrites local changes or commits
  - removes team skills that were deleted from the repo
  - never touches personal skills

### Implementation
- Skill descriptions shortened to 200 characters or fewer, so they can also be uploaded to
  claude.ai.
- The version is set in one place (`plugin.json`).

### Documentation
- README: installation guide, maintenance guide, troubleshooting, pinned stack.

---

## v1.0.0 (2026-11-20)

### Features
- **`vue-architecture`**, the team standard for Vue 3 + frappe-ui 1.2.0 frontends:
  - folder layout, and the page → composable → service → backend data flow
    (`useCall` / `useList`)
  - access checks by capability, not role names
  - backend rules: permission checks, POST-only writes, `get_list`, no N+1 queries
  - size limits, plus a scaffold guide for new Frappe-app frontends
- **`vue-common-components`**: a "which component to use" guide, frappe-ui built-ins first.
  Templates: `DataTable` (on `frappe-ui/list`), `StatusBadge` + `statuses.js`, `SectionCard`,
  `EmptyState`.
- **`frappe-ui`**: the official frappe-ui v1.2.0 skill, unchanged (MIT).
- Templates `api.js` and `notify.js`, compatible with frappe-ui 0.1.x and 1.x.
- `legacy-0.1.md` for apps still on frappe-ui 0.1.x.
- Optional Claude Code plugin install (`team-vue@team-skills`).

### Tested
- All templates built and rendered on frappe-ui 1.2.0 + Vite 7 with no console errors or Vue
  warnings.

### Pinned stack
frappe-ui **1.2.0** · Vue ^3.5 · vue-router ^4.5 · Pinia ^3.0 · Vite ^7.3 ·
@vitejs/plugin-vue ^6.0 · Tailwind ^3.4 (not v4) · Node ≥ 20.19 · Frappe v15+
