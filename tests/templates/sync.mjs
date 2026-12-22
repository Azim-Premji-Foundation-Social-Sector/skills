// Copies the CURRENT skill templates (+ the test app shell in app/) into gen/, which the
// Vite alias '@' points at, so every test run uses exactly what's in skills/.
import { cpSync, mkdirSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const skills = join(here, '..', '..', 'skills')
const gen = join(here, 'gen')
const copy = (from, to) => { mkdirSync(dirname(join(gen, to)), { recursive: true }); cpSync(join(skills, from), join(gen, to), { recursive: true }) }

rmSync(gen, { recursive: true, force: true })
cpSync(join(here, 'app'), gen, { recursive: true })
// vue-architecture
copy('vue-architecture/templates/api.js', 'services/api.js')
copy('vue-architecture/templates/notify.js', 'utils/notify.js')
// vue-common-components
for (const f of ['DataTable.vue', 'EmptyState.vue', 'SectionCard.vue', 'StatusBadge.vue']) copy(`vue-common-components/templates/${f}`, `components/common/${f}`)
copy('vue-common-components/templates/statuses.js', 'config/statuses.js')
// dashboard-guide
copy('dashboard-guide/templates/useDashboardFilters.js', 'composables/useDashboardFilters.js')
copy('dashboard-guide/templates/dashboard.service.js', 'services/dashboard.js')
copy('dashboard-guide/templates/DashboardPage.vue', 'pages/DashboardPage.vue')
// form-design
for (const f of ['FormSection.vue', 'FormField.vue', 'DeclarationList.vue']) copy(`form-design/templates/${f}`, `components/form/${f}`)
copy('form-design/templates/formValidation.js', 'utils/formValidation.js')
copy('form-design/templates/form.service.js', 'services/applicationForm.js')
copy('form-design/templates/ApplicationFormPage.vue', 'pages/ApplicationFormPage.vue')
copy('form-design/templates/form.css', 'form.css')
console.log('synced templates into', gen)
