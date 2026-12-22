---
name: form-design
description: Team look and behaviour for data-entry forms: layout, spacing, labels, hints, frozen fields, errors, accessibility, Save draft, declarations that block Submit. Use when building or reviewing any form.
---

# Form Design

How every data-entry form looks and behaves: application forms, registration, profile, request
forms. Taken from the CLAT admission portal's application form, the team's reference.
Works with `vue-architecture` (layers), `vue-common-components` (building blocks) and `frappe-ui`
(exact props). For Desk forms (DocType JSON), only the **behaviour** rules apply.

## Step 1: check the project
- Read `package.json`: these rules target **frappe-ui 1.x** (`FormControl`, `data-slot` labels).
- Look in `src/components/form/` for `FormSection`, `FormField`, `DeclarationList`. If missing,
  copy them from [templates/](templates/) with the same names and props.
- Make sure `form.css` is imported once, after `frappe-ui/style.css`.

## Layout and spacing

| Element | Rule | Classes |
|---|---|---|
| Page width | One centered column, max ~900px; with a side panel, the form takes the rest | `mx-auto w-full max-w-4xl p-3 sm:p-5` |
| Form card | One card per page/step; more padding than a list card | `app-form rounded-6 border border-outline-gray-1 bg-surface-base p-4 shadow-sm sm:p-6` |
| Card title | Once, at the top: what the form is | `text-xl-semibold text-ink-gray-9`, then `mb-5` |
| Between sections | Hairline + space; none above the first | `space-y-6` on the form; section `border-t border-outline-gray-1 pt-5 first:border-t-0 first:pt-0` |
| Field grid | Two columns from 640px, one on phones | `grid gap-x-10 gap-y-6 sm:grid-cols-2` |
| Wide fields | Textareas, long questions, address, notes span both columns | `sm:col-span-2` (`wide: true` in the schema) |
| Order | Left→right, top→bottom, in the order people read their documents. Pairs that belong together (City / State, Mobile / Alternate mobile) sit side by side | — |

## Typography (title → input → hint)

| Text | Size / weight / colour | Where it's set |
|---|---|---|
| Section heading | 18px, bold (700), `ink-gray-9` | `.form-section-title` |
| Section note | `text-p-sm`, `ink-gray-5`, `mt-1` | `FormSection` `note` |
| **Field label** | **14px, semibold (600), `ink-gray-8`** | `form.css` (`.form-grid [data-slot=label]`) |
| Input text | 14px desktop, **16px on touch screens** (stops iOS zoom) | `form.css` |
| Hint under a field | **12px**, line-height 1.45, `ink-gray-5`, `mt-1` | `form.css` (`[data-slot=description]`) |
| Error | frappe-ui's red message under the field | `FormControl :error` |
| Required | red `*` after the label, from `:required` | never type `*` into a label |

Checkbox and declaration labels stay **normal weight**: they sit outside `.form-grid`.
If the project uses a large serif (e.g. Merriweather), keep these explicit sizes; frappe-ui's
13px label and `text-p-sm` hint look the same size in a serif.

**Wording:** labels are short nouns or one question ("Date of birth", "Do you want University
accommodation?"). Rules and examples go in the hint, not the label. Placeholders only say
*how* to pick (`Select…`, `Type to search…`, `Select date`), never the label or an example
value that looks filled in.

## Frozen (read-only) fields

Fields that come from another record (admit card, allotment list, HR master) are **frozen**:
- Render with `:disabled="true"`. frappe-ui's disabled look is the team's frozen colour:
  **`bg-surface-gray-1`, text `ink-gray-5`, no border**, against editable `bg-surface-gray-2`.
  Don't restyle it, don't use `readonly` with an editable look.
- Hint under it says where it comes from: *"From your CLAT record"*; if it can be corrected,
  add a link under it (*"Request a change"*) to the change-request flow.
- The section note explains once: *"Greyed-out details come from your … record and cannot be
  changed here."*
- No `*` on a frozen field, and it is **never sent back**: the client drops it
  (`editableValues`) and the server ignores it (`LOCKED_FIELDS` in `form_api.py`).
- After submit, the whole form is frozen (or shown as label | value), with a "Submitted on …" line.

## Page length

- One page holds **at most ~6 sections / ~35 fields** (about three screens on a laptop).
  Longer forms become **steps** (tabs or a stepper): Form → Documents → Declarations & Submit,
  with *Back* and *Next* at the bottom of each step.
- Save draft is on **every** step that has inputs; declarations and Submit only on the last.
- Hide fields that don't apply (`shownWhen`) instead of showing "N/A" boxes; a hidden field is
  not required and not sent.
- Never a scroll box inside the page: the page scrolls, the form does not.

## Buttons: Save draft and Submit

- Bottom of the card, right-aligned, after a hairline: `[Save draft] [Submit]`.
  `flex flex-wrap items-center justify-end gap-2 border-t border-outline-gray-1 pt-4`.
- **Save draft**: secondary `Button`, `icon-left="lucide-save"`, `:loading` while saving.
  Saves whatever is filled, **no required checks**, never blocked by errors. Toast *"Draft
  saved."*, and a quiet *"Draft saved at 10:42"* / *"Unsaved changes"* on the left.
- **Submit**: the one `variant="solid"` button, `icon-left="lucide-send"`, `type="submit"`.
  It stays clickable: a click checks everything and shows what's missing (a disabled button
  can't explain itself). Then `dialog.confirm` (*"You cannot change the form after submitting."*).
- Also save automatically before anything that reloads the record (an upload, a change request),
  so typed values aren't lost. Warn on leaving with unsaved changes (`beforeunload`).

## Declarations: no Submit without them

- Last section (or last step), titled **Declarations**, each one a full-width checkbox with the
  full sentence as its label. Never pre-ticked.
- Submit with any unticked → that row turns `bg-surface-red-1` with *"Please accept this
  declaration"*, and it is listed in the error summary. Ticking clears that row's error at once.
- **The server refuses too**: `check_submission()` throws *"Please accept all the declarations."*
  Call it from the DocType controller's `validate()` when submitting, so no API path skips it.
- Store declarations as `Check` fields (0/1) on the record, so you can show who agreed to what.

## Validation

- One rule set, used three times: on blur (format), on Submit (required + format +
  declarations), and on the server (same rules, in Python). Template: `formValidation.js`.
- Text fields check on **blur**, selects/dates on **change**. Errors clear as soon as fixed.
- Messages say what to do: *"Enter the 6-digit PIN code"*, not *"Invalid"*. Missing → *"Required"*.
- **Error summary** after a failed Submit: a red box at the top of the card (`role="alert"`) that
  takes focus, says *"There are 3 problems to fix before submitting"*, lists each one in form
  order as a link (*"City: Required"*) that focuses the field, and shrinks as problems are fixed.
  The same message stays under each field (frappe-ui marks it `aria-invalid`).
- Never colour alone: every error has text. Keep what was typed when the server returns an error.
- Don't mark fields `reqd` in the DocType JSON if drafts must save; enforce on submit instead.

## Inputs and accessibility (WCAG 2.2 AA)

- `autocomplete` on personal fields (`name`, `bday`, `email`, `tel-national`, `street-address`,
  `address-level2`, `address-level1`, `postal-code`): set `autocomplete` in the schema.
- Phone, PIN, Aadhaar, roll and ID numbers: text + `inputmode="numeric"` + `maxlength`, **never
  `type="number"`** (drops leading zeros, changes on scroll). Strip spaces and dashes; accept `+91`.
- Never block paste. No Reset / Clear button. Button labels are verbs (*Submit application*).
- Ask only what's needed and never the same thing twice in one process: prefill what you know.
- Explain sensitive questions (religion, category, income) in the hint: why it's asked.
- Keyboard only: every control reachable in visual order, focus ring visible, nothing sticky
  covering the focused field. Works at 200% zoom.
- Multi-step: show *"Step 2 of 4"*; before a legal or money submit, a **review page** with
  Change links (WCAG 3.3.4); after submit, a confirmation with a reference number and next steps.
  Session time-outs warn first, and drafts survive them.

Full list with reasons and sources (GOV.UK, WCAG 2.2, NN/g, Baymard):
[references/industry-standards.md](references/industry-standards.md).

## Templates

| File | Copy to | What it is |
|---|---|---|
| [form.css](templates/form.css) | `src/form.css` | label / hint / heading sizes, 16px inputs on phones |
| [FormSection.vue](templates/FormSection.vue) | `components/form/` | heading + note + two-column grid |
| [FormField.vue](templates/FormField.vue) | `components/form/` | one schema field over `FormControl`; frozen + `#locked-action` |
| [DeclarationList.vue](templates/DeclarationList.vue) | `components/form/` | declaration checkboxes with red error rows |
| [formValidation.js](templates/formValidation.js) | `utils/` | `validateForm`, `fieldError`, `editableValues`, `isShown` |
| [form.service.js](templates/form.service.js) | `services/applicationForm.js` | `get` / `saveDraft` / `submit` endpoints |
| [ApplicationFormPage.vue](templates/ApplicationFormPage.vue) | `pages/` | the whole pattern wired together, with the error summary |
| [form_api.py](templates/form_api.py) | `<app>/api/` | own-record API, frozen fields ignored, server checks |

Review an existing form with [references/form-review-checklist.md](references/form-review-checklist.md).

## Before finishing
- [ ] Two-column grid, `gap-x-10 gap-y-6`, one column at 360px with no sideways scroll
- [ ] Labels 14px semibold, hints 12px grey, section headings 18px bold
- [ ] Frozen fields disabled (grey), with source hint, never sent, ignored by the server
- [ ] Save draft works with an empty form; Submit checks everything and confirms
- [ ] Submit refused (client **and** server) until every declaration is ticked
- [ ] Failed Submit shows a focused error summary with links; errors have text, not just colour
- [ ] `autocomplete` on personal fields; IDs and phones are text + `inputmode`, not `type="number"`
- [ ] Whole form usable with the keyboard alone
- [ ] Every whitelisted method checks permission / own record; writes are `POST`
- [ ] Playwright test: empty Submit shows the summary and makes no submit call; Save draft saves
