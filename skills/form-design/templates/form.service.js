// src/services/applicationForm.js — endpoints for templates/form_api.py.
// Factories return useCall instances: call them only during component setup.
import { useCall } from 'frappe-ui'
import { method } from './api' // vue-architecture/templates/api.js

const M = 'myapp.api.application_form.' // ← your app's module path

export const formApi = {
  // { values, locked: [fieldname], submitted, submitted_on }
  get: (options = {}) => useCall({ url: method(M + 'get_form'), ...options }),

  // no required checks: a draft may be incomplete
  saveDraft: (options = {}) => useCall({ url: method(M + 'save_draft'), method: 'POST', immediate: false, ...options }),

  // the server checks required fields and declarations again before it accepts
  submit: (options = {}) => useCall({ url: method(M + 'submit_form'), method: 'POST', immediate: false, ...options }),
}
