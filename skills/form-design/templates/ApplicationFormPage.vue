<template>
  <!-- Team form page: one card, titled sections, two-column grid, frozen fields greyed out,
       Save draft beside Submit, declarations that block Submit. Replace SECTIONS / DECLARATIONS. -->
  <div class="mx-auto w-full max-w-4xl p-3 sm:p-5">
    <LoadingText v-if="!loaded && !formCall.error" />
    <ErrorMessage v-else-if="!loaded" :message="formCall.error" />

    <section v-else class="app-form rounded-6 border border-outline-gray-1 bg-surface-base p-4 shadow-sm sm:p-6">
      <header class="mb-5">
        <h2 class="text-xl-semibold text-ink-gray-9">Application form</h2>
        <p class="mt-1 text-p-sm text-ink-gray-5">
          Fields marked <span class="text-ink-red-4">*</span> are required. Save a draft at any time and finish later.
        </p>
      </header>

      <Alert
        v-if="submitted"
        class="mb-5"
        theme="green"
        title="Submitted"
        :description="submittedOn ? `Submitted on ${submittedOn}. The form can no longer be changed.` : 'The form can no longer be changed.'"
      />

      <!-- error summary (GOV.UK pattern): after a failed Submit, at the top, takes focus, links to each
           problem, and shrinks as problems are fixed. Screen readers announce it (role="alert"). -->
      <div
        v-if="summary.length"
        ref="summaryEl"
        tabindex="-1"
        role="alert"
        aria-labelledby="error-summary-title"
        class="mb-5 rounded-6 border-2 border-outline-red-3 bg-surface-red-1 p-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-outline-gray-3"
      >
        <h2 id="error-summary-title" class="text-lg-semibold text-ink-red-7">
          There {{ summary.length === 1 ? 'is a problem' : `are ${summary.length} problems` }} to fix before submitting
        </h2>
        <ul class="mt-2 space-y-1">
          <li v-for="item in summary" :key="item.name">
            <button type="button" class="text-left text-base font-medium text-ink-red-7 underline underline-offset-2" @click="goTo(item.name)">
              {{ item.label }}: {{ item.message }}
            </button>
          </li>
        </ul>
      </div>

      <form class="space-y-6" novalidate @submit.prevent="submit">
        <FormSection v-for="section in SECTIONS" :key="section.title" :title="section.title" :note="section.note">
          <FormField
            v-for="field in section.fields.filter((f) => isShown(f, draft))"
            :key="field.name"
            :field="field"
            :model-value="draft[field.name]"
            :required="isRequired(field, draft)"
            :locked="locked.has(field.name)"
            locked-hint="From your admission record"
            :disabled="submitted"
            :error="errors[field.name]"
            @update:model-value="(v) => onInput(field, v)"
            @blur="check(field)"
          >
            <!-- point this at your change-request page (a RouterLink in a real app) -->
            <template v-if="field.changeRequest && !submitted" #locked-action>
              <a :href="`#request-${field.name}`" class="font-medium text-ink-blue-link hover:underline">Request a change</a>
            </template>
          </FormField>
        </FormSection>

        <!-- declarations: full width, normal-weight labels (outside the field grid on purpose) -->
        <section class="border-t border-outline-gray-1 pt-5" aria-labelledby="declarations-heading">
          <h3 id="declarations-heading" class="form-section-title">Declarations</h3>
          <p class="mt-1 text-p-sm text-ink-gray-5">Tick each declaration. The form cannot be submitted until all are ticked.</p>
          <DeclarationList class="mt-3" :items="DECLARATIONS" :values="draft" :errors="errors" :disabled="submitted" @change="onDeclaration" />
        </section>

        <!-- actions: secondary Save draft, then the one primary action, on the right -->
        <div v-if="!submitted" class="flex flex-wrap items-center justify-end gap-2 border-t border-outline-gray-1 pt-4">
          <span v-if="dirty" class="mr-auto text-p-sm text-ink-gray-5">Unsaved changes</span>
          <span v-else-if="savedAt" class="mr-auto text-p-sm text-ink-gray-5">Draft saved at {{ savedAt }}</span>
          <Button label="Save draft" icon-left="lucide-save" :loading="saveCall.loading" @click="saveDraft" />
          <Button type="submit" variant="solid" label="Submit" icon-left="lucide-send" :loading="submitCall.loading" />
        </div>
      </form>
    </section>
  </div>
</template>

<script setup>
import { Alert, Button, dialog, ErrorMessage, LoadingText } from 'frappe-ui'
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import DeclarationList from '@/components/form/DeclarationList.vue'
import FormField from '@/components/form/FormField.vue'
import FormSection from '@/components/form/FormSection.vue'
import { formApi } from '@/services/applicationForm'
import { editableValues, fieldError, isEmpty, isRequired, isShown, validateForm } from '@/utils/formValidation'
import { notify } from '@/utils/notify'

// ---- the form, as data. Same fieldnames as the DocType; same rules as form_api.py.
const mobile = (v) => (/^[6-9]\d{9}$/.test(v) ? '' : 'Enter a 10-digit mobile number starting with 6, 7, 8 or 9')
const SECTIONS = [
  {
    title: 'Personal details',
    note: 'Greyed-out details come from your admission record and cannot be changed here. If one is wrong, request a change.',
    fields: [
      { name: 'full_name', label: 'Full name', required: true, autocomplete: 'name', changeRequest: true },
      { name: 'gender', label: 'Gender', type: 'select', options: ['Female', 'Male', 'Other'], required: true, changeRequest: true },
      { name: 'date_of_birth', label: 'Date of birth', type: 'date', required: true, autocomplete: 'bday', description: 'As on your Class X marks card.' },
      { name: 'mobile', label: 'Mobile number', required: true, inputmode: 'numeric', maxlength: 10, autocomplete: 'tel-national', check: mobile, changeRequest: true },
      { name: 'nationality', label: 'Nationality', required: true },
      { name: 'religion', label: 'Religion' },
    ],
  },
  {
    title: 'Address',
    fields: [
      { name: 'address', label: 'Address', type: 'textarea', required: true, maxlength: 300, autocomplete: 'street-address' },
      { name: 'city', label: 'City', required: true, autocomplete: 'address-level2' },
      { name: 'pincode', label: 'PIN code', required: true, inputmode: 'numeric', maxlength: 6, autocomplete: 'postal-code', check: (v) => (/^[1-9]\d{5}$/.test(v) ? '' : 'Enter the 6-digit PIN code') },
      {
        name: 'hostel_required',
        label: 'Do you want University accommodation?',
        type: 'select',
        options: ['Yes', 'No'],
        required: true,
        description: 'The accommodation fee is paid with the University fee.',
      },
      // shown and required only for "Yes"
      { name: 'hostel_note', label: 'Anything the hostel office should know?', wide: true, shownWhen: (d) => d.hostel_required === 'Yes' },
    ],
  },
]
const DECLARATIONS = [
  { name: 'decl_information_accurate', summary: 'Accuracy declaration', label: 'I declare that all the information and documents provided are true and accurate.' },
  { name: 'decl_receive_communications', summary: 'Communications declaration', label: 'I agree to receive communications on my email and mobile.' },
]
const CHECK_ON_CHANGE = new Set(['select', 'combobox', 'date', 'checkbox']) // no blur on these

// ---- state
const draft = reactive({})
const locked = ref(new Set())
const errors = ref({})
const loaded = ref(false)
const submitted = ref(false)
const submittedOn = ref('')
const dirty = ref(false)
const savedAt = ref('')
const triedSubmit = ref(false)
const summaryEl = ref(null)
const opts = () => ({ locked: locked.value, declarations: DECLARATIONS })
const payload = () => ({ data: editableValues(SECTIONS, draft, opts()) })

function apply(data) {
  if (!data) return
  Object.assign(draft, data.values || {})
  locked.value = new Set(data.locked || [])
  submitted.value = !!data.submitted
  submittedOn.value = data.submitted_on || ''
  loaded.value = true
}

const formCall = formApi.get({ onSuccess: apply })
const saveCall = formApi.saveDraft()
const submitCall = formApi.submit()

// ---- error summary: problems in form order, named the way the form names them
const NAMES = [...SECTIONS.flatMap((s) => s.fields.map((f) => [f.name, f.label])), ...DECLARATIONS.map((d) => [d.name, d.summary || d.label])]
const ORDER = new Map(NAMES.map(([name], i) => [name, i]))
const LABELS = new Map(NAMES)
const summary = computed(() =>
  !triedSubmit.value
    ? []
    : Object.entries(errors.value)
        .filter(([name]) => ORDER.has(name))
        .sort(([a], [b]) => ORDER.get(a) - ORDER.get(b))
        .map(([name, message]) => ({ name, label: LABELS.get(name), message })),
)
function goTo(name) {
  const box = document.querySelector(`.app-form [data-field="${name}"]`)
  if (!box) return
  box.scrollIntoView({ behavior: 'smooth', block: 'center' })
  box.querySelector('input:not([type="hidden"]), textarea, button')?.focus({ preventScroll: true })
}

// ---- field checks: on blur (text) or on change (select/date); errors clear as soon as they are fixed
function check(field) {
  const msg = fieldError(field, draft, locked.value)
  if (msg) errors.value[field.name] = msg
  else if (errors.value[field.name] && errors.value[field.name] !== 'Required') delete errors.value[field.name]
}
function onInput(field, value) {
  draft[field.name] = value
  dirty.value = true
  if (errors.value[field.name] === 'Required' && !isEmpty(value)) delete errors.value[field.name]
  if (errors.value[field.name] || CHECK_ON_CHANGE.has(field.type)) check(field)
}
function onDeclaration(name, checked) {
  draft[name] = checked
  dirty.value = true
  delete errors.value[name]
}

// ---- Save draft: no required checks, never blocked by errors
async function saveDraft() {
  try {
    await saveCall.submit(payload())
    apply(saveCall.data)
    dirty.value = false
    savedAt.value = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    notify.success('Draft saved.')
  } catch (err) {
    notify.error(err)
  }
}

// ---- Submit: everything required + every declaration, then confirm. The server checks again.
async function submit() {
  const found = validateForm(SECTIONS, draft, opts())
  errors.value = found.errors
  triedSubmit.value = true
  if (found.count) {
    await nextTick()
    summaryEl.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    summaryEl.value?.focus({ preventScroll: true })
    return
  }
  dialog.confirm({
    title: 'Submit the form?',
    message: 'Please check your details. You cannot change the form after submitting.',
    confirmLabel: 'Submit',
    // a rejected promise shows the server's message inside the dialog
    onConfirm: async () => {
      await submitCall.submit(payload())
      apply(submitCall.data)
      dirty.value = false
      triedSubmit.value = false
      notify.success('Submitted. Thank you!')
    },
  })
}

// ---- leaving with unsaved changes: let the browser ask
const warnUnsaved = (e) => {
  if (dirty.value && !submitted.value) e.preventDefault()
}
onMounted(() => window.addEventListener('beforeunload', warnUnsaved))
onBeforeUnmount(() => window.removeEventListener('beforeunload', warnUnsaved))
</script>
