# Choosing a visual for "What changed"

Use at most one or two, only when they explain the change faster than a bullet list. Pick the
smallest view that makes the point. Place each visual next to the bullet it supports, and keep
only the calls, files, fields and boundaries a reviewer needs.

This menu is adapted from Dex Horthy's `show-me` skill, via Matt Pocock's `pr` skill; see
[../CREDITS.md](../CREDITS.md).

**Logic or a rule** as pseudocode:

```text
on submit(application)
  if any declaration is unticked
    refuse with "Tick all declarations"
  save and set status = Submitted
```

**Runtime flow** as a call tree:

```text
submit_form (api/application_form.py)
  _own_doc(for_write=True)
  check_submission(doc)
  doc.save()
```

**Screen structure** as a component tree:

```text
<ApplicationFormPage>  (src/pages/ApplicationForm.vue)
  useApplicationForm()
  <FormSection title="Personal details">
    <FormField name="full_name" locked />
```

**Where things live** as a shallow file tree:

```text
leave_management/
├── api/leave_balance.py      # whitelisted reads
├── patches/v2_0/...          # backfill for half-day leave
└── doctype/leave_application/
```

**Interaction between parts** as Mermaid:

```mermaid
sequenceDiagram
    participant Page
    participant API
    participant Job
    Page->>API: export_drilldown(filters)
    API->>Job: enqueue(queue="long")
    Job-->>Page: realtime "export ready"
```

**What changes in a shape that already exists** as a diff:

```diff
 leave_application.py
   validate()
     validate_dates()
-    update_balance()
+    if not self.half_day:
+        update_balance()
+    else:
+        update_balance(days=0.5)
```

Show a whole block only when most of it is new, or the reviewer needs the exact target shape.
