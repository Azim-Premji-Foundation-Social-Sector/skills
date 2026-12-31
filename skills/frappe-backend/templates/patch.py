# <app>/patches/v1_0/set_default_priority.py — team template for a data patch (Frappe v15 and v16).
#
# List it in <app>/patches.txt under the right section:
#
#   [pre_model_sync]     # runs BEFORE DocType JSON changes are applied (e.g. copy a column
#                        # that the new schema drops or renames)
#   [post_model_sync]    # runs AFTER the schema is up to date (most patches)
#   <app>.patches.v1_0.set_default_priority
#
# Rules: safe to run twice, safe on a site with no data, no prompts, no user context.
# Frappe records each patch once in "Patch Log", but a patch must not depend on that:
# re-runs happen (a renamed line, a restored backup, a manual `bench execute`).

import frappe

DOCTYPE = "Service Request"  # ← your DocType
FIELD = "priority"  # ← the field to backfill
DEFAULT = "Medium"  # ← the value for rows that have none


def execute():
	# Safe on sites where the DocType or column doesn't exist (yet / any more).
	if not frappe.db.table_exists(DOCTYPE) or not frappe.db.has_column(DOCTYPE, FIELD):
		return

	table = frappe.qb.DocType(DOCTYPE)
	# Only rows that still need it: a second run changes nothing.
	(
		frappe.qb.update(table)
		.set(table[FIELD], DEFAULT)
		.where(table[FIELD].isnull() | (table[FIELD] == ""))
	).run()

	# No frappe.db.commit() needed: migrate commits after each patch.
	# Very large tables: update in batches of names and commit between batches instead.
