// src/utils/formValidation.js — one set of rules for blur checks, Save draft and Submit.
// The server checks the same rules again (templates/form_api.py): this file is UX, not security.
//
// A section:  { title, note?, fields: [field, …] }
// A field:    { name, label, type?, options?, required?, description?, wide?,
//               check?(value, draft) → message | '', shownWhen?(draft) → bool,
//               inputmode?, maxlength?, autocomplete? }   autocomplete: 'name', 'tel-national', 'postal-code', …
//   required may be a function of the draft (e.g. "guardian only when parents unavailable").
// A declaration: { name, label, summary? }  → a checkbox that must be ticked before Submit.
//   summary: a short name for the error summary ("Accuracy declaration"); defaults to the label.

export const isEmpty = (v) =>
  v === null || v === undefined || (typeof v === 'string' && v.trim() === '') || (Array.isArray(v) && v.length === 0)

export const isShown = (field, draft) => !field.shownWhen || !!field.shownWhen(draft)

export const isRequired = (field, draft) =>
  typeof field.required === 'function' ? !!field.required(draft) : !!field.required

/** Format message for one filled field, or ''. Frozen (locked) and hidden fields are never checked. */
export function fieldError(field, draft, locked = new Set()) {
  if (locked.has(field.name) || !isShown(field, draft) || !field.check) return ''
  const v = draft[field.name]
  return isEmpty(v) ? '' : field.check(typeof v === 'string' ? v.trim() : v, draft) || ''
}

/**
 * Every problem before Submit: { errors: { fieldname: message }, count }.
 * Required → "Required"; format problems → the field's own message;
 * unticked declarations → "Please accept this declaration".
 * Save draft never calls this: a draft may be incomplete.
 */
export function validateForm(sections, draft, { locked = new Set(), declarations = [] } = {}) {
  const errors = {}
  for (const section of sections) {
    for (const field of section.fields) {
      if (locked.has(field.name) || !isShown(field, draft)) continue
      if (isRequired(field, draft) && isEmpty(draft[field.name])) errors[field.name] = 'Required'
      else {
        const msg = fieldError(field, draft, locked)
        if (msg) errors[field.name] = msg
      }
    }
  }
  for (const d of declarations) if (!draft[d.name]) errors[d.name] = 'Please accept this declaration'
  return { errors, count: Object.keys(errors).length }
}

/** The values to send: editable, shown fields and the declarations. Frozen fields are never sent. */
export function editableValues(sections, draft, { locked = new Set(), declarations = [] } = {}) {
  const out = {}
  for (const section of sections) {
    for (const field of section.fields) {
      if (!locked.has(field.name) && isShown(field, draft)) out[field.name] = draft[field.name] ?? null
    }
  }
  for (const d of declarations) out[d.name] = draft[d.name] ? 1 : 0
  return out
}
