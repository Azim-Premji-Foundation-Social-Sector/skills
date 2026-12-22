<template>
  <!-- One schema field. Frozen (locked) fields are shown greyed out with a hint and never sent back.
       data-error marks the field so Submit can scroll to the first problem. -->
  <div :class="wide ? 'sm:col-span-2' : ''" :data-error="error ? '' : undefined" :data-field="field.name">
    <FormControl
      :model-value="modelValue"
      :type="field.type || 'text'"
      :label="field.label"
      :required="required && !locked"
      :disabled="locked || disabled"
      :options="field.options"
      :placeholder="placeholder"
      :description="locked ? lockedHint : field.description"
      :error="error || undefined"
      :inputmode="field.inputmode"
      :maxlength="field.maxlength"
      :autocomplete="field.autocomplete"
      :rows="field.type === 'textarea' ? 3 : undefined"
      @update:model-value="(v) => emit('update:modelValue', v)"
      @blur="emit('blur')"
    />
    <!-- a frozen field: how to get it corrected (e.g. a "Request a change" link) -->
    <p v-if="locked && $slots['locked-action']" class="mt-1 text-xs">
      <slot name="locked-action" />
    </p>
  </div>
</template>

<script setup>
import { FormControl } from 'frappe-ui'
import { computed } from 'vue'

const props = defineProps({
  // { name, label, type?, options?, required?, description?, wide?, inputmode?, maxlength?, autocomplete? }
  field: { type: Object, required: true },
  modelValue: { type: [String, Number, Boolean, Array, Object], default: null },
  // already resolved for the current draft (formValidation.isRequired)
  required: { type: Boolean, default: false },
  locked: { type: Boolean, default: false },
  lockedHint: { type: String, default: 'From your record: cannot be changed here' },
  disabled: { type: Boolean, default: false },
  error: { type: String, default: '' },
})
const emit = defineEmits(['update:modelValue', 'blur'])

const wide = computed(() => props.field.wide || props.field.type === 'textarea')
const placeholder = computed(() => {
  if (props.locked) return undefined
  if (props.field.type === 'select') return 'Select…'
  if (props.field.type === 'combobox') return 'Type to search…'
  if (props.field.type === 'date') return 'Select date'
  return undefined
})
</script>
