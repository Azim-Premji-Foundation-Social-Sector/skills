# <app>/api/test_service_request.py — team template: permission tests for whitelisted methods
# (Frappe v15 and v16).
#
# Run:  bench --site <test-site> run-tests --module <app>.api.test_service_request
# (the site needs "allow_tests": true; never run tests against a live site)
#
# Covers the three checks every permission change needs:
#   1. a full-access user can do it,
#   2. a restricted user is refused,
#   3. the refusal comes from the server: the whitelisted method itself is called directly.

import frappe

try:  # v16
	from frappe.tests import IntegrationTestCase as TestCase
except ImportError:  # v15
	from frappe.tests.utils import FrappeTestCase as TestCase

from your_app.api import service_request as api  # ← your app and module

DOCTYPE = api.DOCTYPE
FULL_USER = "test-full-access@example.com"
RESTRICTED_USER = "test-restricted@example.com"
FULL_ROLE = "System Manager"  # ← a role that has read/write on DOCTYPE in your app


def _user(email, roles):
	if not frappe.db.exists("User", email):
		frappe.get_doc(
			{"doctype": "User", "email": email, "first_name": email.split("@")[0], "send_welcome_email": 0}
		).insert(ignore_permissions=True)  # test setup, not app code
	user = frappe.get_doc("User", email)
	user.add_roles(*roles)
	return email


class TestServiceRequestAPI(TestCase):
	@classmethod
	def setUpClass(cls):
		super().setUpClass()
		_user(FULL_USER, [FULL_ROLE])
		_user(RESTRICTED_USER, [])  # no role with access to DOCTYPE

	def setUp(self):
		frappe.set_user("Administrator")
		self.doc = frappe.get_doc({"doctype": DOCTYPE, "subject": "Test request"}).insert()  # ← required fields

	def tearDown(self):
		frappe.set_user("Administrator")

	def test_full_access_user_can_read_and_update(self):
		frappe.set_user(FULL_USER)
		self.assertEqual(api.get_request(self.doc.name)["name"], self.doc.name)
		api.update_request(self.doc.name, {"subject": "Changed"})
		self.assertEqual(frappe.db.get_value(DOCTYPE, self.doc.name, "subject"), "Changed")

	def test_restricted_user_is_refused_by_the_server(self):
		frappe.set_user(RESTRICTED_USER)
		with self.assertRaises(frappe.PermissionError):
			api.get_request(self.doc.name)
		with self.assertRaises(frappe.PermissionError):
			api.update_request(self.doc.name, {"subject": "Hacked"})
		frappe.set_user("Administrator")
		self.assertEqual(frappe.db.get_value(DOCTYPE, self.doc.name, "subject"), "Test request")

	def test_restricted_user_cannot_list(self):
		frappe.set_user(RESTRICTED_USER)
		with self.assertRaises(frappe.PermissionError):
			api.list_requests()

	def test_fields_outside_the_allowlist_are_rejected(self):
		frappe.set_user(FULL_USER)
		with self.assertRaises(frappe.ValidationError):
			api.update_request(self.doc.name, {"owner": "someone@else.com"})

	def test_sort_field_outside_the_allowlist_is_rejected(self):
		frappe.set_user(FULL_USER)
		with self.assertRaises(frappe.ValidationError):
			api.list_requests(order_by="name; drop table x")
