---
name: frappe-backend
description: Team rules for Frappe backend code: permissions and roles, whitelisted APIs, safe queries, controllers, hooks, patches, migrate safety. Use when writing or reviewing any Frappe Python.
---

# Frappe Backend

How the team writes production Frappe code (v15 and v16): DocType controllers, whitelisted
methods, permission hooks, patches, background jobs, Server Scripts. Every rule here exists
because breaking it has leaked data or lost data somewhere.

Works with: `frappe-app-dev` (running sites, migrate and tests with Pilot), `frappe-code-review`
(Frappe's own review checklist: correctness, concurrency, performance), `vue-architecture`
(the Vue side of an API), `dashboard-guide` and `form-design` (their own backend templates follow
these rules).

## 0. Check the project first
- Frappe version: `grep __version__ apps/frappe/frappe/__init__.py`. Some behaviour differs
  between v15 and v16 (marked **v15/v16** below).
- Read `hooks.py` (`permission_query_conditions`, `has_permission`, `doc_events`, `scheduler_events`),
  the DocType JSON permissions and `patches.txt` before adding anything. Reuse existing helpers,
  roles and fields; don't invent new ones.

## 1. Permissions and roles
Access comes from **Frappe's permission system**: DocPerm / Custom DocPerm, User Permissions,
permlevels, `permission_query_conditions` and `has_permission` hooks. Check access with
`doc.check_permission(ptype)` / `frappe.has_permission(doctype, ptype, doc)`, not role names, so
an admin can change who sees what in Role Permissions Manager without a code change.

**Hardcode a role only where the permission table can't express it**, with a one-line comment
saying why:
- safety guards for destructive or admin-only actions (bulk delete, settings, data fixes):
  `System Manager`, `Administrator`;
- security boundaries: Guest / portal / applicant vs staff, "own records only" scoping in hooks;
- roles a workflow or approval chain is defined around;
- shipping default roles and permissions (DocType JSON, fixtures, install hooks).

Never hardcode roles to show or hide data the permission system should control. Hiding a button
is UX only: **the server checks permission in every whitelisted method.**

Permission hooks: see [templates/permissions.py](templates/permissions.py).
- `permission_query_conditions(user, doctype)` returns a SQL condition string for list queries.
  Escape every value with `frappe.db.escape()`.
- `has_permission(doc, ptype, user)` can only **deny**. Return `True` when you have no objection
  and `False` to deny. **Never fall through to `None`:** v15 treats it as "no opinion", but
  v16 treats it as **deny**.
- Write both hooks for the same rule, or lists and single records disagree.

## 2. Whitelisted methods
Template: [templates/api.py](templates/api.py).
- **First line checks permission** (`doc.check_permission(...)` or `frappe.has_permission(...)`).
- **Validate every argument**: type, length, allowed values. Parse JSON with `frappe.parse_json`
  and reject anything that isn't the expected shape.
- Writes: `@frappe.whitelist(methods=["POST"])`. Allow-list editable fields; never
  `doc.update(client_data)`.
- `allow_guest=True` only when truly public. Add `@rate_limit(limit=…, seconds=…)` and validate
  input harder than usual.
- Return shaped dicts (`{"rows": [...], "can_create": True}`), not whole documents with
  fields the caller shouldn't see.

## 3. Reads and queries
- User-facing reads: `frappe.get_list` (applies permissions). `frappe.get_all`, `frappe.db.*`,
  `frappe.qb` and raw SQL **skip permissions**: use them only for internal logic, or add the
  conditions yourself.
- SQL: parameters only (`%s`, `%(name)s`) or `frappe.qb`. Never build SQL from strings with user
  input. `order_by` and field names from the client go through an **allowlist**.
- No N+1 queries: batch lookups with `filters={"name": ["in", names]}`.
- Speed: index every column you filter or join on, **in code** (`search_index: 1` in the
  DocType JSON, or `frappe.db.add_index` in a patch), never by hand on one server. Aggregate in
  SQL, not Python. `get_value` for one column instead of `get_doc`. Cache with
  `frappe.utils.caching` (`@request_cache`, `@redis_cache`, `@site_cache`), not in
  `frappe.local` / `frappe.flags`. Targets and details: `frappe-code-review` §3.
- **v16** rejects SQL functions written as strings in `fields` (`"count(*) as n"`); use the dict
  form (`{"COUNT": "*", "as": "n"}`). v15 only accepts the string. The `dashboard-guide`
  template shows a helper that works on both.

## 4. Where business rules live
Business rules go in the **DocType controller** or `doc_events` in `hooks.py`, never only in
the frontend. A rule in JS alone is skipped by the API, imports and other apps.

| Hook | Use it for |
|---|---|
| `validate` | checks and derived fields on every save (runs before insert and update) |
| `before_submit` / `on_submit` | rules and side effects of submitting |
| `on_cancel` | undoing what `on_submit` did |
| `on_trash` | refusing or cleaning up a delete |
| `on_update` | side effects after save (other docs, notifications) |

- Messages: `frappe.throw(_("…"))`. Wrap user-facing strings in `_()` (Python) / `__()` (JS).
  Use the right exception (`frappe.PermissionError`, `frappe.DoesNotExistError`,
  `frappe.ValidationError`) so the API returns the right status.
- Unexpected errors in jobs: `frappe.log_error(title=…)` instead of swallowing them.

## 5. Things that need a reason
- `ignore_permissions=True` / `ignore_mandatory=True`: only for **system actions** (a scheduler
  job, a guest form creating its own record, an install hook), each with a comment. Never to make
  a permission error go away. Fix the permission instead.
- `frappe.db.commit()`: not in request or controller code (Frappe commits at the end of the
  request, and a mid-request commit breaks rollback on error). Fine in long background jobs
  between batches.
- Slow work (big exports, emails to many, recalculations): `frappe.enqueue(…, queue="long",
  job_id=…, deduplicate=True)`, not the request.
- Attach fields: `save_file(…, df="fieldname")`, or you get a duplicate File row.

## 6. Schema, patches and migrate
- Schema changes go in the DocType JSON (developer mode) and are committed. When you edit JSON
  by hand (DocType, Workspace, sidebar), **bump `modified`**, or migrate skips it.
- Renaming a DocType or field needs a **rename patch** (`rename_doc`, `rename_field`); just
  changing the name loses data.
- Data changes go in **idempotent patches** listed in `patches.txt`, under
  `[pre_model_sync]` (before the schema changes) or `[post_model_sync]` (after; most patches).
  A patch must be safe to run twice and on a site with no data. Template:
  [templates/patch.py](templates/patch.py).
- **Before `bench migrate`**, check that every app is on the expected branch
  (`bench version`, `git -C apps/<app> branch`). A DocType missing from the code makes migrate
  **delete it and its data**.
- Don't force re-import Workspace JSON in developer mode (it can delete the workspace).

## 7. Server Scripts
- No comprehensions, lambdas or generator expressions over script variables (RestrictedPython
  scoping breaks them). Use plain `for` loops.
- Test on the Python version production runs.
- Same permission rules as Python code: `frappe.get_list` for user-facing reads.

## 8. Docs
New Markdown docs go in the app's `spec/` folder, grouped by module, linked from
`spec/README.md`. When `domain-modeling` or `improve-codebase-architecture` want a
`GLOSSARY.md` or ADRs in a Frappe app, use `spec/GLOSSARY.md` and `spec/adr/`.

## 9. Tests
Template: [templates/test_api.py](templates/test_api.py) (works on v15 and v16).
- Add or update tests for changed logic: `bench --site <site> run-tests --module <app>.<path>`.
- Permission changes: test with **one full-access user, one restricted user, and a direct API
  call** (the restricted user calling the whitelisted method must get `PermissionError`).

## 10. Live sites
Never write to a live or production site or database unless asked. For a live change, hand over
the code plus a tested step-by-step guide (backup, migrate, patches, `bench build`, restart,
clear cache). Never print or commit secrets or `site_config.json` values.

## Before finishing
Go through [references/review-checklist.md](references/review-checklist.md). Run the related
tests, `ruff` if the repo uses it, and check `git status` shows only intended files.
