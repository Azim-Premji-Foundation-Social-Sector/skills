# Frappe backend review checklist

Use before handing over, and when reviewing someone else's PR. Every "no" needs a fix or a
written reason.

## Permissions
- [ ] Access is decided by Role Permissions / User Permissions / permission hooks, not by
      checking role names in code.
- [ ] Every hardcoded role is a safety guard, security boundary, workflow role or shipped
      default, **with a comment saying why**.
- [ ] Every `@frappe.whitelist()` method checks permission on the server before doing anything.
- [ ] `has_permission` hooks return `True` or `False`, never `None` (v16 treats `None` as deny).
- [ ] A `has_permission` hook has a matching `permission_query_conditions` hook (or a reason it
      doesn't), so lists and single records agree.
- [ ] Values in `permission_query_conditions` go through `frappe.db.escape()`.

## Whitelisted methods
- [ ] Every argument is validated (type, length, allowed values); JSON parsed with
      `frappe.parse_json` and its shape checked.
- [ ] Writes use `methods=["POST"]`.
- [ ] Writes set only allow-listed fields; no `doc.update(client_data)`.
- [ ] `allow_guest=True` only where truly public, with `@rate_limit` and strict validation.
- [ ] Responses are shaped dicts; nothing the caller shouldn't see.

## Queries
- [ ] User-facing reads use `frappe.get_list`. Any `get_all` / `frappe.db.*` / `frappe.qb` / raw
      SQL is internal-only or applies the permission conditions itself.
- [ ] No SQL built from strings with user input; `%s` / `%(name)s` parameters or `frappe.qb`.
- [ ] `order_by` and field names from the client are checked against an allowlist.
- [ ] No queries inside loops over records (N+1).
- [ ] Columns used in filters and joins are indexed in code (`search_index` or a patch).
- [ ] Aggregates in `fields` work on the Frappe version the app runs (v16 needs the dict form).

## Business rules and side effects
- [ ] Rules live in the controller (`validate`, `on_submit`, …) or `doc_events`, not only in JS.
- [ ] User messages use `frappe.throw(_("…"))` with the right exception type; strings wrapped in
      `_()` / `__()`.
- [ ] Every `ignore_permissions` / `ignore_mandatory` is a system action with a comment.
- [ ] No `frappe.db.commit()` in request or controller code.
- [ ] Slow work goes through `frappe.enqueue` (with `job_id` + `deduplicate=True` where repeats
      are possible).
- [ ] `save_file` for an Attach field passes `df=`.

## Schema and patches
- [ ] DocType JSON changes are committed; hand-edited JSON has a bumped `modified`.
- [ ] Renames use a rename patch (`rename_doc`, `rename_field`).
- [ ] Each new patch is in `patches.txt` under the right section and is safe to run twice and on
      an empty site.
- [ ] Deployment notes say: check app branches, then `bench migrate`; `bench build --app <app>` if
      frontend changed; restart; clear cache after permission changes.

## Tests and handover
- [ ] Tests cover the changed logic.
- [ ] Permission changes are tested with a full-access user, a restricted user, and a direct call
      to the whitelisted method.
- [ ] `ruff` (if the repo uses it) and the related tests pass.
- [ ] Nothing was written to a live site; no secrets or `site_config.json` values in code,
      logs or commits.
- [ ] `git status` shows only the intended files.
