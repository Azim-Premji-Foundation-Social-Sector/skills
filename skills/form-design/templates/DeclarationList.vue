<template>
  <!-- Declarations: each must be ticked before Submit. An unticked one turns its row red with a message. -->
  <div class="space-y-3">
    <div
      v-for="d in items"
      :key="d.name"
      class="rounded-4 p-2"
      :class="errors[d.name] ? 'bg-surface-red-1' : ''"
      :data-error="errors[d.name] ? '' : undefined"
      :data-field="d.name"
    >
      <FormControl
        type="checkbox"
        :model-value="!!values[d.name]"
        :label="d.label"
        :disabled="disabled"
        @update:model-value="(v) => emit('change', d.name, !!v)"
      />
      <ErrorMessage v-if="errors[d.name]" class="ml-6 mt-1" :message="errors[d.name]" />
    </div>
  </div>
</template>

<script setup>
import { ErrorMessage, FormControl } from 'frappe-ui'

defineProps({
  // [{ name: 'decl_information_accurate', label: 'I declare that …' }]
  items: { type: Array, required: true },
  // { [name]: true | 1 | false | 0 }
  values: { type: Object, required: true },
  // { [name]: message }
  errors: { type: Object, default: () => ({}) },
  disabled: { type: Boolean, default: false },
})
// change(name, checked): the parent updates its draft and clears the error
const emit = defineEmits(['change'])
</script>
