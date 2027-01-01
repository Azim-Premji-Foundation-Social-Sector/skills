# Example PR description

An illustrative Frappe change, written in the team format. Names and numbers are made up.

---

**Title:** `fix(leave): stop double-counting half-day leave in the balance`

## Why
Employees who take half-day leave see a full day deducted from their balance, so HR corrects
balances by hand every month. Closes #214.

## What changed
- `Leave Application.validate()` deducts 0.5 days when **Half Day** is ticked, instead of 1.
- New patch `v2_0.fix_half_day_balances` recalculates balances for half-day applications
  submitted since 1 April 2026. It only touches rows where the stored value differs, so it's
  safe to run twice.
- Added tests for half-day, full-day and cancelled half-day applications.

```diff
 validate()
   validate_dates()
-  update_balance()
+  update_balance(days=0.5 if self.half_day else self.total_days)
```

## How to test
1. On a test site, log in as an employee with 10 days' balance.
2. Apply for half-day leave and have it approved.
3. The balance shows 9.5 (before this change: 9).
4. Cancel the application: the balance returns to 10.

**Results:**
`bench --site test run-tests --module leave_management.doctype.leave_application.test_leave_application`
→ 14 passed. `test_half_day_deducts_half` failed before the fix and passes now.
The patch, run twice on a copy of production data: 37 balances corrected on the first run, 0 on
the second.

**Not tested:** multi-company setups (none of our sites use them).

## Risk and rollback
**Risk:** Medium. It changes balances users see, and the patch rewrites existing balance rows.
**Rollback:** revert the commit. The patch can't be reverted automatically; take a database
backup before migrating, and restore the `Leave Ledger Entry` table from it if needed.

## Deployment notes
1. Check `leave_management` is on `main` and all other apps on their release branches.
2. Back up the site: `bench --site <site> backup`.
3. `bench --site <site> migrate` (runs `v2_0.fix_half_day_balances`).
4. `bench restart`.
No frontend changes, so no `bench build`.
