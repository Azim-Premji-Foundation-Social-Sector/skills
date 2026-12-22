<template>
  <!-- One titled block of a form: heading, optional note, two-column field grid (one column on phones).
       Sections are siblings: the first has no top rule, the rest get a hairline and space above. -->
  <section class="border-t border-outline-gray-1 pt-5 first:border-t-0 first:pt-0" :aria-labelledby="headingId">
    <h3 :id="headingId" class="form-section-title">{{ title }}</h3>
    <p v-if="note" class="mt-1 text-p-sm text-ink-gray-5">{{ note }}</p>
    <div class="form-grid mt-4 grid gap-x-10 gap-y-6 sm:grid-cols-2">
      <slot />
    </div>
    <!-- a section-level notice (e.g. a fee or eligibility rule), below the fields -->
    <p v-if="$slots.footer" class="mt-3 text-p-sm text-ink-gray-6">
      <slot name="footer" />
    </p>
  </section>
</template>

<script setup>
import { useId } from 'vue'

defineProps({
  title: { type: String, required: true },
  // one line under the heading: what the section is for, or why some fields are frozen
  note: { type: String, default: '' },
})
const headingId = useId()
</script>
