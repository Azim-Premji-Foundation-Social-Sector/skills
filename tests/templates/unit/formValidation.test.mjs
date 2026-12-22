// Unit tests for form-design/templates/formValidation.js (copied into gen/ by sync.mjs).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { editableValues, fieldError, isRequired, validateForm } from '../gen/utils/formValidation.js'

const pin = (v) => (/^[1-9]\d{5}$/.test(v) ? '' : 'Enter the 6-digit PIN code')
const SECTIONS = [
  {
    title: 'A',
    fields: [
      { name: 'gender', label: 'Gender', required: true },
      { name: 'city', label: 'City', required: true },
      { name: 'pincode', label: 'PIN', required: true, check: pin },
      { name: 'religion', label: 'Religion' },
      { name: 'hostel_required', label: 'Hostel', required: true },
      { name: 'hostel_note', label: 'Note', required: (d) => d.hostel_required === 'Yes', shownWhen: (d) => d.hostel_required === 'Yes' },
    ],
  },
]
const DECLS = [{ name: 'decl_a', label: 'A' }, { name: 'decl_b', label: 'B' }]
const locked = new Set(['gender'])
const opts = { locked, declarations: DECLS }
const complete = { gender: 'Female', city: 'Pune', pincode: '411001', hostel_required: 'No', decl_a: true, decl_b: 1 }

test('a complete form has no errors', () => {
  assert.deepEqual(validateForm(SECTIONS, complete, opts), { errors: {}, count: 0 })
})

test('empty form: required fields and every declaration, frozen field skipped', () => {
  const { errors, count } = validateForm(SECTIONS, {}, opts)
  assert.deepEqual(Object.keys(errors).sort(), ['city', 'decl_a', 'decl_b', 'hostel_required', 'pincode'])
  assert.equal(errors.city, 'Required')
  assert.equal(errors.decl_a, 'Please accept this declaration')
  assert.equal(count, 5)
  assert.equal(errors.gender, undefined, 'frozen fields are never required')
})

test('one unticked declaration alone blocks submit', () => {
  const { errors, count } = validateForm(SECTIONS, { ...complete, decl_b: false }, opts)
  assert.deepEqual(errors, { decl_b: 'Please accept this declaration' })
  assert.equal(count, 1)
})

test('blank strings count as empty', () => {
  assert.equal(validateForm(SECTIONS, { ...complete, city: '   ' }, opts).errors.city, 'Required')
})

test('format check runs on filled values only, trimmed', () => {
  const f = SECTIONS[0].fields[2]
  assert.equal(fieldError(f, { pincode: '' }), '')
  assert.equal(fieldError(f, { pincode: ' 411001 ' }), '')
  assert.equal(fieldError(f, { pincode: '0123' }), 'Enter the 6-digit PIN code')
  assert.equal(validateForm(SECTIONS, { ...complete, pincode: '12' }, opts).errors.pincode, 'Enter the 6-digit PIN code')
})

test('conditional field: hidden is not required, shown is', () => {
  assert.equal(validateForm(SECTIONS, complete, opts).errors.hostel_note, undefined)
  assert.equal(validateForm(SECTIONS, { ...complete, hostel_required: 'Yes' }, opts).errors.hostel_note, 'Required')
  assert.equal(isRequired(SECTIONS[0].fields[5], { hostel_required: 'Yes' }), true)
})

test('editableValues drops frozen and hidden fields, sends declarations as 0/1', () => {
  const out = editableValues(SECTIONS, { ...complete, hostel_note: 'x', decl_b: false }, opts)
  assert.equal('gender' in out, false, 'frozen field not sent')
  assert.equal('hostel_note' in out, false, 'hidden field not sent')
  assert.equal(out.religion, null)
  assert.equal(out.decl_a, 1)
  assert.equal(out.decl_b, 0)
})
