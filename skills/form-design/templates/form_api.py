# <app>/api/application_form.py — team template for a form with Save draft + Submit (Frappe v15+).
#
#   get_form()            → { values, locked, submitted, submitted_on } for the user's own record
#   save_draft(data)      → saves what is filled; NO required checks (a draft may be incomplete)
#   submit_form(data)     → saves, then refuses unless every required field and declaration is set
#
# The client runs the same checks first (formValidation.js); this file is the one that counts.
# Replace DOCTYPE and the field tuples with your own and check each field exists in the DocType.
# In the DocType JSON, do NOT mark these fields "Mandatory" (reqd), or Save draft fails:
# required-on-submit is enforced by check_submission(), called from the controller.

import frappe
from frappe import _
from frappe.utils import cint, format_datetime, now_datetime

DOCTYPE = "Application Form"  # ← your DocType
EDITABLE_FIELDS = (
	"full_name", "gender", "date_of_birth", "mobile", "nationality", "religion",
	"address", "city", "pincode", "hostel_required", "hostel_note",
)  # fmt: skip
REQUIRED_ON_SUBMIT = (
	"full_name", "gender", "date_of_birth", "mobile", "nationality",
	"address", "city", "pincode", "hostel_required",
)  # fmt: skip
DECLARATIONS = ("decl_information_accurate", "decl_receive_communications")
# Frozen fields: filled from another record (e.g. an allotment list) and locked once they have a
# value. The client greys them out; the server ignores any value sent for them.
LOCKED_FIELDS = ("full_name", "gender", "mobile")
MAX_TEXT = 500


# ---------------------------------------------------------------- helpers


def _own_doc(for_write=False):
	"""The signed-in user's own record. "Own records only" is the security boundary here."""
	names = frappe.get_list(DOCTYPE, filters={"owner": frappe.session.user}, pluck="name", limit=1)
	if not names:
		frappe.throw(_("No application found for your account."), frappe.DoesNotExistError)
	doc = frappe.get_doc(DOCTYPE, names[0])
	doc.check_permission("write" if for_write else "read")
	if for_write and doc.submitted_on:
		frappe.throw(_("The form is already submitted and cannot be changed."))
	return doc


def _locked(doc):
	return {f for f in LOCKED_FIELDS if doc.get(f)}


def _clean(data, doc):
	"""Only known, editable, non-frozen fields; strings trimmed; declarations as 0/1."""
	data = frappe.parse_json(data) if isinstance(data, str) else (data or {})
	if not isinstance(data, dict):
		frappe.throw(_("Invalid form data."))
	locked = _locked(doc)
	values = {}
	for f in EDITABLE_FIELDS:
		if f in data and f not in locked:
			v = data[f]
			if v is not None and not isinstance(v, (str, int, float)):
				frappe.throw(_("Invalid value for {0}.").format(doc.meta.get_label(f)))
			values[f] = v.strip()[:MAX_TEXT] if isinstance(v, str) else v
	for f in DECLARATIONS:
		if f in data:
			values[f] = 1 if cint(data[f]) else 0
	return values


def check_submission(doc):
	"""Required fields + declarations. Call from the controller's validate() when the record is
	being submitted (e.g. `if self.submitted_on: check_submission(self)`), so the rule holds for
	every path, not only this API."""
	missing = [doc.meta.get_label(f) for f in REQUIRED_ON_SUBMIT if not doc.get(f)]
	if missing:
		frappe.throw(_("Please fill: {0}").format(", ".join(missing)))
	if not all(cint(doc.get(f)) for f in DECLARATIONS):
		frappe.throw(_("Please accept all the declarations."))


def _form(doc):
	return {
		"values": {f: doc.get(f) for f in (*EDITABLE_FIELDS, *DECLARATIONS)},
		"locked": sorted(_locked(doc)),
		"submitted": bool(doc.submitted_on),
		"submitted_on": format_datetime(doc.submitted_on) if doc.submitted_on else "",
	}


# ---------------------------------------------------------------- endpoints


@frappe.whitelist()
def get_form():
	return _form(_own_doc())


@frappe.whitelist(methods=["POST"])
def save_draft(data):
	doc = _own_doc(for_write=True)
	doc.update(_clean(data, doc))
	doc.save()
	return _form(doc)


@frappe.whitelist(methods=["POST"])
def submit_form(data):
	doc = _own_doc(for_write=True)
	doc.update(_clean(data, doc))
	check_submission(doc)  # here too, so the message comes back before anything is written
	doc.submitted_on = now_datetime()
	doc.save()
	return _form(doc)
