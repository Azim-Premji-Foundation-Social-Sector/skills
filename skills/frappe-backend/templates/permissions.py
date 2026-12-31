# <app>/permissions.py — team template: "applicants see only their own records" (Frappe v15 and v16).
#
# Use a hook like this only for rules Role Permissions can't express. Plain "this role can read
# this DocType" belongs in the DocType's permissions, and "only records of my region" usually
# belongs in User Permissions, not here.
#
# Register both functions in hooks.py, so lists and single records follow the same rule:
#
#   permission_query_conditions = {
#       "Service Request": "<app>.permissions.service_request_query",
#   }
#   has_permission = {
#       "Service Request": "<app>.permissions.service_request_has_permission",
#   }
#
# After changing hooks: bench --site <site> clear-cache

import frappe

DOCTYPE = "Service Request"  # ← your DocType
OWNER_FIELD = "owner"  # ← the field holding the applicant's user id
# Security boundary the permission table can't express: users with this portal role may read
# the DocType (via DocPerm), but only their own rows. Staff roles are not affected.
PORTAL_ROLE = "Applicant"  # ← your portal role


def _is_scoped(user):
	"""True if this user must be limited to their own records."""
	if user == "Administrator":
		return False
	roles = frappe.get_roles(user)
	return PORTAL_ROLE in roles and "System Manager" not in roles


def service_request_query(user=None, doctype=None):
	"""Extra WHERE condition for frappe.get_list / list views. Return "" for no restriction."""
	user = user or frappe.session.user
	if not _is_scoped(user):
		return ""
	# Always escape values going into SQL.
	return f"`tab{DOCTYPE}`.`{OWNER_FIELD}` = {frappe.db.escape(user)}"


def service_request_has_permission(doc, ptype=None, user=None, debug=False):
	"""Can only deny. Return True for "no objection", False to deny.

	Never return None: v15 treats None as "no opinion", but v16 treats it as a denial.
	"""
	user = user or frappe.session.user
	if not _is_scoped(user):
		return True
	return doc.get(OWNER_FIELD) == user
