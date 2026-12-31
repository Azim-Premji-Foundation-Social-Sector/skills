# <app>/api/service_request.py — team template for whitelisted methods (Frappe v15 and v16).
#
#   get_request(name)                         → one record the user can read, plus can_* flags
#   list_requests(status, start, page_length, order_by)  → permission-aware, paginated list
#   update_request(name, data)   [POST]       → writes only allow-listed fields, after a write check
#   submit_enquiry(email, message)  [guest, POST, rate-limited] → public form creating a record
#
# Replace DOCTYPE and the field tuples with your own and check each field exists in the DocType.
# Every method: validate arguments → check permission → do the work → return a shaped dict.

import frappe
from frappe import _
from frappe.rate_limiter import rate_limit
from frappe.utils import cint, validate_email_address

DOCTYPE = "Service Request"  # ← your DocType
ENQUIRY_DOCTYPE = "Service Enquiry"  # ← the DocType a guest form creates
STATUSES = ("Open", "Pending", "Completed", "Cancelled")
LIST_FIELDS = ["name", "subject", "status", "modified"]  # what the list page shows
EDITABLE_FIELDS = ("subject", "status", "description")  # what the client may change
SORTABLE = {"modified", "creation", "subject", "status"}  # allowlist for ORDER BY
MAX_PAGE = 100
MAX_TEXT = 2000


# ---------------------------------------------------------------- helpers


def _name(value):
	"""A record name from the client: a non-empty string of sane length."""
	if not isinstance(value, str) or not value.strip() or len(value) > 140:
		frappe.throw(_("Invalid record."), frappe.ValidationError)
	return value.strip()


def _get(name, ptype="read"):
	"""Load a record and check the user's permission on it. Use at the top of every method."""
	name = _name(name)
	if not frappe.db.exists(DOCTYPE, name):
		frappe.throw(_("{0} {1} not found").format(_(DOCTYPE), name), frappe.DoesNotExistError)
	doc = frappe.get_doc(DOCTYPE, name)
	doc.check_permission(ptype)  # raises frappe.PermissionError
	return doc


def _shape(doc):
	return {
		"name": doc.name,
		"subject": doc.get("subject"),
		"status": doc.get("status"),
		"description": doc.get("description"),
		"modified": str(doc.modified),
		"can_write": doc.has_permission("write"),
	}


# ---------------------------------------------------------------- reads


@frappe.whitelist()
def get_request(name):
	return _shape(_get(name, "read"))


@frappe.whitelist()
def list_requests(status=None, start=0, page_length=20, order_by="modified"):
	frappe.has_permission(DOCTYPE, "read", throw=True)

	filters = {}
	if status:
		if status not in STATUSES:
			frappe.throw(_("Invalid status."))
		filters["status"] = status
	if order_by not in SORTABLE:  # never pass client text into ORDER BY
		frappe.throw(_("Invalid sort field."))
	start = max(cint(start), 0)
	page_length = min(max(cint(page_length), 1), MAX_PAGE)

	rows = frappe.get_list(  # get_list applies permissions; get_all would not
		DOCTYPE,
		filters=filters,
		fields=LIST_FIELDS,
		order_by=f"{order_by} desc",
		limit_start=start,
		limit_page_length=page_length,
	)
	return {
		"rows": rows,
		"can_create": frappe.has_permission(DOCTYPE, "create"),
	}


# ---------------------------------------------------------------- writes


@frappe.whitelist(methods=["POST"])
def update_request(name, data):
	doc = _get(name, "write")

	data = frappe.parse_json(data) if isinstance(data, str) else data
	if not isinstance(data, dict):
		frappe.throw(_("Invalid data."))
	unknown = set(data) - set(EDITABLE_FIELDS)
	if unknown:
		frappe.throw(_("These fields can't be changed: {0}").format(", ".join(sorted(unknown))))
	if "status" in data and data["status"] not in STATUSES:
		frappe.throw(_("Invalid status."))
	for field, value in data.items():
		if value is not None and (not isinstance(value, str) or len(value) > MAX_TEXT):
			frappe.throw(_("Invalid value for {0}.").format(field))
		doc.set(field, value)

	doc.save()  # runs the controller's validate(); permission was checked in _get()
	return _shape(doc)


# ---------------------------------------------------------------- public (guest)


@frappe.whitelist(allow_guest=True, methods=["POST"])
@rate_limit(limit=5, seconds=60 * 60)  # 5 per hour per IP: guest endpoints get abused
def submit_enquiry(email, message):
	if not isinstance(email, str) or not validate_email_address(email.strip()):
		frappe.throw(_("Enter a valid email address."))
	if not isinstance(message, str) or not message.strip() or len(message) > MAX_TEXT:
		frappe.throw(_("Enter a message of up to {0} characters.").format(MAX_TEXT))

	doc = frappe.get_doc(
		{"doctype": ENQUIRY_DOCTYPE, "email": email.strip(), "message": message.strip()}
	)
	# System action: a guest has no create permission, by design. Only these two validated
	# fields are set, so ignoring permissions here can't be used to write anything else.
	doc.insert(ignore_permissions=True)
	return {"ok": True}
