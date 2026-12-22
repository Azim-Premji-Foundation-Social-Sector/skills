# Form standards behind this skill

The team rules in `SKILL.md` follow these public standards. Use this page when a case isn't
covered there, or to explain *why* a rule exists in a review.

Sources: GOV.UK Design System (forms, error summary, question pages, check answers),
WCAG 2.2 level AA, Nielsen Norman Group form-usability research, Baymard Institute checkout studies.

## Questions and labels
| Rule | Why | Source |
|---|---|---|
| Every input has a visible label above it; never a placeholder as the label | Placeholders vanish on typing and are low-contrast | WCAG 3.3.2, NN/g |
| Ask only what you need, and never the same thing twice in one process (reuse or prefill it) | Every extra field costs completions | WCAG 3.3.7 Redundant Entry, Baymard |
| One question per label; plain words; explain *why* for sensitive questions (religion, category) | Fewer wrong answers, more trust | GOV.UK |
| Hints for format and rules ("As on your Class X marks card"), under the label, before the error | People read top to bottom | GOV.UK |
| Mark required fields (team: red `*`) **and** say so once at the top; or mark the few optional ones "(optional)" | Either convention works if it's consistent across the app | NN/g, GOV.UK |
| Group related questions under a heading (`<section>` + heading, or `fieldset`/`legend` for radios/checkboxes) | Screen readers announce the group | WCAG 1.3.1 |

## Input types
| Rule | Why | Source |
|---|---|---|
| `autocomplete` on personal fields: `name`, `bday`, `email`, `tel-national`, `street-address`, `address-level2` (city), `address-level1` (state), `postal-code` | Browsers and password managers fill them; required for AA | WCAG 1.3.5 |
| Phone, PIN code, Aadhaar, roll and ID numbers: `type="text"` + `inputmode="numeric"` + `maxlength`, **not** `type="number"` | `number` drops leading zeros, adds spinners, changes on scroll | GOV.UK |
| Never block paste (passwords, IDs, account numbers) | Blocks password managers and people copying from documents | WCAG 3.3.8, NCSC |
| Under ~7 options: radios/select visible; long lists: `combobox` with search | Fewer clicks; searchable for long lists | NN/g |
| Dates people know (birth date): allow typing the date, not only a calendar | Scrolling a calendar back 20 years is slow | GOV.UK |
| Field width hints the answer's length (PIN short, address wide) | Shows what's expected | GOV.UK, Baymard |
| Trim spaces and accept common formats (`+91 98…`, `98… …`) instead of rejecting them | Be liberal in what you accept | GOV.UK |

## Errors
| Rule | Why | Source |
|---|---|---|
| Validate on Submit; format checks on blur at the earliest, never on every keystroke | Errors while typing are noise | NN/g, GOV.UK |
| After a failed Submit: an **error summary** at the top, focused, listing each problem as a link to its field | Keyboard and screen-reader users land on what to fix | GOV.UK, WCAG 3.3.1 |
| The same message next to the field, and the field marked `aria-invalid` | The summary says what, the field says where | WCAG 3.3.1, 4.1.2 |
| Messages say how to fix it: "Enter the 6-digit PIN code", not "Invalid input" | | WCAG 3.3.3 |
| Never colour alone: text + red border/background | Colour-blind users | WCAG 1.4.1 |
| Keep what was typed when an error comes back from the server | Retyping loses people | Baymard |

## Buttons
| Rule | Why | Source |
|---|---|---|
| One primary button, labelled with the action ("Submit application", "Save and continue"), not "OK" | Clear outcome | GOV.UK |
| No Reset / Clear all button | Destroys work by mis-click, rarely wanted | NN/g |
| Don't disable Submit to signal errors: let it run and show the summary | A disabled button can't say why | GOV.UK |
| Targets at least 24 × 24 px (team: frappe-ui sizes already meet it; aim for 44 px on phones) | Touch accuracy | WCAG 2.5.8 |
| Show progress while saving/submitting (`:loading`) and stop double submits | Prevents duplicates | Baymard |

## Long and multi-step forms
| Rule | Why | Source |
|---|---|---|
| Split long forms into steps; show "Step 2 of 4" and the step names | People see how much is left | NN/g, GOV.UK |
| Save on every step (Save draft / "Save and continue"); people can leave and return | Long forms get finished over days | GOV.UK |
| Before an important, final submit (legal, money, admission): a **review page** ("Check your answers") with Change links | Error prevention is required for legal/financial data | WCAG 3.3.4 |
| After submit: a confirmation with a reference number and what happens next; send it by email too | Proof and next steps | GOV.UK |
| Session time-outs warn first and let people extend; drafts survive a time-out | Timing adjustable | WCAG 2.2.1 |
| Warn before leaving with unsaved changes | | NN/g |

## Accessibility checklist (WCAG 2.2 AA)
- [ ] Every control reachable and usable with the keyboard alone; focus order follows the visual order
- [ ] Visible focus ring on every control; nothing sticky covers the focused field (2.4.11)
- [ ] Labels are programmatically tied to inputs (frappe-ui `FormControl :label` does this)
- [ ] Errors announced: summary with `role="alert"`, fields `aria-invalid`, message linked by `aria-describedby` (frappe-ui does the last two)
- [ ] Text contrast ≥ 4.5:1, input borders/focus ≥ 3:1; frozen fields still readable (`ink-gray-5` on `surface-gray-1`)
- [ ] Works at 200% zoom and at 320–360px wide without sideways scrolling
- [ ] Status messages (Saved, Submitted) announced without moving focus (toasts do this)
