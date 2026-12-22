# Form review checklist

Use it to review a form (new or existing). Each line is pass / fail; fix fails before merging.
Check at 1280px and at 360px, signed in as a normal user (not Administrator).

## Look
- [ ] One card per page/step, `p-4 sm:p-6`, page column `max-w-4xl` centered
- [ ] Card title once at the top; sections with an 18px bold heading and a hairline between them
- [ ] Two-column grid from 640px (`gap-x-10 gap-y-6`); one column on phones; no sideways scroll at 360px
- [ ] Textareas, addresses and long questions span both columns
- [ ] Field labels 14px semibold `ink-gray-8`; hints 12px `ink-gray-5`; checkbox labels normal weight
- [ ] Red `*` from `:required` only, never typed into the label; none on frozen fields
- [ ] Placeholders say how to pick (`Select…`), never look like a filled-in value
- [ ] Only one solid (primary) button on the screen: Submit (or Next on a step)

## Frozen fields
- [ ] Shown disabled (frappe-ui grey: `bg-surface-gray-1`, `ink-gray-5`), not restyled
- [ ] Hint says where the value comes from; "Request a change" link where correction is possible
- [ ] Not included in the save/submit payload
- [ ] Server ignores them even if sent (try it with a direct API call)

## Length
- [ ] ≤ ~6 sections / ~35 fields per page; longer forms split into steps with Back / Next
- [ ] Fields that don't apply are hidden, not shown empty; hidden fields aren't required or sent

## Save draft
- [ ] On every step with inputs, secondary, left of Submit, with a loading state
- [ ] Works on an empty form (no required checks); shows "Draft saved." and the time
- [ ] Data typed before an upload / reload is saved first, not lost
- [ ] Leaving with unsaved changes asks first

## Submit and declarations
- [ ] Submit with nothing filled: every problem highlighted, and a focused error summary at the top
      lists them in form order; each link focuses its field; the summary shrinks as they are fixed
- [ ] Submit with all fields but one declaration unticked: refused, that row red, no submit request sent
- [ ] Ticking a declaration clears its error at once
- [ ] Server refuses a submit without all declarations (direct API call) with a clear message
- [ ] Confirm dialog before the final submit; after it, the form is read-only with "Submitted on …"
- [ ] Declarations stored as Check fields on the record

## Validation and security
- [ ] Format checks on blur (text) / change (select, date); messages say what to do
- [ ] Errors have text, not only colour; failing fields are `aria-invalid`
- [ ] `autocomplete` on personal fields; phone / PIN / ID numbers are text + `inputmode`, not `type="number"`
- [ ] Paste allowed everywhere; no Reset button; the whole form works with the keyboard alone
- [ ] Multi-step: "Step N of M"; review page before a legal/money submit; confirmation with a reference
- [ ] Same rules in the client and in Python; required-on-submit enforced in the controller
- [ ] Whitelisted methods: own record / `check_permission`, writes `methods=["POST"]`, every argument validated
- [ ] No `ignore_permissions`, no `v-html` with record data, user strings wrapped in `_()` / `__()`
- [ ] Playwright e2e covers: empty submit blocked, declaration blocks submit, Save draft saves
