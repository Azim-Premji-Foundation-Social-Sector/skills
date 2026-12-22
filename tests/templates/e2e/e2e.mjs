// End-to-end tests for the Vue templates (Playwright + Vite dev server + mock backend).
// Dev mode on purpose: it surfaces Vue warnings and the frappe-ui/charts pre-bundling issue.
// PW_CHANNEL=chrome uses an installed Chrome instead of Playwright's Chromium.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
let pass = 0, fail = 0
const ok = (cond, name) => { cond ? pass++ : fail++; console.log(`  ${cond ? 'PASS' : 'FAIL'}  ${name}`) }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const server = await createServer({ root, configFile: join(root, 'vite.config.js'), server: { port: 5199, strictPort: true }, logLevel: 'error' })
await server.listen()
const base = 'http://localhost:5199'
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {})
const problems = []
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
// Known frappe-ui 1.2.0 warnings from its own dialog.confirm (utils/dialog.ts keeps the
// ImperativeConfirmDialog component in reactive state and gives the reka DialogContent no
// Description). Not caused by the templates; anything else still fails the run.
const LIBRARY_WARNINGS = [/component that was made reactive:\s*\{name: ImperativeConfirmDialog/i, /Missing `Description` or `aria-describedby="undefined"` for DialogContent/]
page.on('console', (m) => { if (['warning', 'error'].includes(m.type()) && !LIBRARY_WARNINGS.some((re) => re.test(m.text()))) problems.push(`${m.type()}: ${m.text()}`) })
page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))
page.on('response', (r) => { if (r.status() >= 400) problems.push(`HTTP ${r.status()} ${r.url()}`) })
const calls = async () => (await fetch(`${base}/__calls`)).json()

try {
  console.log('dashboard-guide: DashboardPage.vue')
  await page.goto(base + '/', { waitUntil: 'networkidle' })
  await page.getByText('Overdue requests (6)').waitFor({ timeout: 30000 })
  const text = await page.innerText('body')
  ok(/1,240/.test(text), 'KPI total formatted (1,240)')
  ok(/92\.4/.test(text), 'completion rate shown')
  ok(text.includes('Updated 26 Nov, 10:42'), 'last-updated timestamp shown')
  ok(text.includes('All permitted units'), 'scope sentence shown')
  ok(text.includes('SR-0001'), 'overdue table rows')
  ok((await page.locator('svg, canvas').count()) > 0, 'charts rendered')
  ok((await calls()).filter((c) => c.method === 'get_dashboard').length === 1, 'exactly one get_dashboard on load')

  await page.getByRole('button', { name: 'View Overdue' }).click()
  await page.getByText('120 records').waitFor({ timeout: 10000 })
  ok(true, 'KPI click opens drilldown with total')
  await page.getByRole('dialog').getByRole('button', { name: 'Next' }).click()
  await page.getByText('SR-0051').waitFor({ timeout: 10000 })
  ok((await calls()).some((c) => c.method === 'get_drilldown' && c.start === '50'), 'Next requests start=50 (server paging)')
  await page.keyboard.press('Escape')
  await sleep(300)

  await page.getByRole('button', { name: 'Reset' }).click()
  await sleep(600)
  ok((await calls()).filter((c) => c.method === 'get_dashboard').length === 1, 'Reset at defaults does not refetch')

  await page.setViewportSize({ width: 360, height: 800 })
  await sleep(1200)
  const sw = await page.evaluate(() => document.documentElement.scrollWidth)
  ok(sw <= 360, `no sideways scroll after resizing to 360px (scrollWidth ${sw})`)

  console.log('vue-common-components: DataTable, StatusBadge, SectionCard, EmptyState; vue-architecture: notify')
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto(base + '/components', { waitUntil: 'networkidle' })
  await page.getByText('All tasks').waitFor()
  const body = await page.innerText('body')
  ok(['Alpha task', 'Beta task', 'Gamma', '3 of 3 records'].every((s) => body.includes(s)), 'DataTable renders rows + count')
  ok(body.includes('Nothing here') && body.includes('Empty demo'), 'empty states render')
  ok(await page.locator('a[href="/components#T-2"]').count() === 1, 'rowRoute renders rows as links')
  await page.getByPlaceholder('Search').first().fill('alpha')
  await sleep(200)
  ok((await page.innerText('body')).includes('1 of 3 records'), 'search filters rows')
  await page.getByPlaceholder('Search').first().fill('')
  await page.getByRole('button', { name: 'Subject' }).first().click()
  await sleep(200)
  const firstRow = await page.locator('a[href^="/components#"]').first().innerText()
  ok(firstRow.includes('Alpha task'), 'sorting by Subject puts Alpha first')
  ok((await page.locator('#notify-check').innerText()) === 'Server says no', 'notify.errorMessage strips HTML from server messages')
  console.log('form-design: ApplicationFormPage, FormSection, FormField, DeclarationList, form.css')
  await fetch(`${base}/__reset_form`)
  await page.goto(base + '/form', { waitUntil: 'networkidle' })
  await page.getByText('Application form').waitFor({ timeout: 30000 })
  const field = (name) => page.locator(`[data-field="${name}"]`)
  const style = (sel, props) => page.locator(sel).first().evaluate((el, ps) => ps.map((p) => getComputedStyle(el)[p]), props)
  const formCalls = async (m) => (await calls()).filter((c) => c.method === m)

  ok((await style('[data-field="city"] [data-slot="label"]', ['fontSize', 'fontWeight'])).join() === '14px,600', 'field label 14px semibold')
  ok((await style('[data-field="date_of_birth"] [data-slot="description"]', ['fontSize']))[0] === '12px', 'hint under a field 12px')
  ok((await style('.form-section-title', ['fontSize', 'fontWeight'])).join() === '18px,700', 'section heading 18px bold')
  ok((await style('[data-field="decl_information_accurate"] label', ['fontWeight']))[0] !== '600', 'declaration labels stay normal weight')

  const mobileInput = field('mobile').locator('input')
  ok(await mobileInput.isDisabled() && (await mobileInput.inputValue()) === '9000044101', 'frozen field is disabled and shows the record value')
  const [frozenBg] = await style('[data-field="mobile"] input', ['backgroundColor'])
  const [editBg] = await style('[data-field="city"] input', ['backgroundColor'])
  ok(frozenBg !== editBg, 'frozen field background differs from an editable one')
  ok((await field('mobile').innerText()).includes('From your admission record') && (await field('mobile').getByText('Request a change').count()) === 1, 'frozen field shows its source and a Request a change link')

  const box = async (name) => field(name).boundingBox()
  const [cityBox, pinBox, addrBox] = [await box('city'), await box('pincode'), await box('address')]
  ok(Math.abs(cityBox.y - pinBox.y) < 2 && pinBox.x > cityBox.x, 'two-column grid at 1280px (City | PIN code)')
  ok(addrBox.width > cityBox.width * 1.8, 'textarea spans both columns')
  const ac = await Promise.all([['city', 'input'], ['pincode', 'input'], ['address', 'textarea'], ['mobile', 'input']].map(([n, t]) => field(n).locator(t).getAttribute('autocomplete')))
  ok(ac.join() === 'address-level2,postal-code,street-address,tel-national', `autocomplete attributes reach the inputs (${ac.join()})`)
  ok((await page.getByRole('alert').count()) === 0, 'no error summary before the first Submit')

  await page.getByRole('button', { name: 'Submit' }).click()
  await sleep(300)
  ok((await page.locator('.app-form [data-error]').count()) >= 6, 'empty Submit highlights required fields and declarations')
  ok((await page.locator('form [data-field^="decl_"]').getByText('Please accept this declaration').count()) === 2, 'each unticked declaration shows its message in its row')
  ok((await field('mobile').getAttribute('data-error')) === null, 'frozen fields are never flagged')
  ok((await formCalls('submit_form')).length === 0, 'empty Submit sends no submit request')
  const summaryBox = page.getByRole('alert').filter({ hasText: 'to fix before submitting' })
  const summaryText = await summaryBox.innerText()
  ok(/There are \d+ problems to fix before submitting/.test(summaryText) && summaryText.includes('City: Required') && summaryText.includes('Accuracy declaration: Please accept this declaration'), 'error summary lists every problem at the top')
  ok(summaryText.indexOf('Date of birth') < summaryText.indexOf('City') && summaryText.indexOf('City') < summaryText.indexOf('Accuracy declaration'), 'error summary follows the form order')
  ok(await summaryBox.evaluate((el) => el === document.activeElement), 'focus moves to the error summary')
  ok((await field('city').locator('input').getAttribute('aria-invalid')) === 'true', 'a field with an error is aria-invalid')
  await summaryBox.getByRole('button', { name: 'City: Required' }).click()
  await sleep(400)
  ok(await field('city').locator('input').evaluate((el) => el === document.activeElement), 'a summary link focuses its field')

  await field('city').locator('input').fill('Pune')
  await page.getByRole('button', { name: 'Save draft' }).click()
  await page.getByText(/Draft saved at/).waitFor({ timeout: 10000 })
  const saved = (await formCalls('save_draft')).at(-1)?.data || {}
  ok(saved.city === 'Pune' && !('mobile' in saved) && !('gender' in saved), 'Save draft saves an incomplete form and never sends frozen fields')
  ok((await field('city').getAttribute('data-error')) === null, 'fixing a field clears its error')

  const dob = field('date_of_birth').locator('input')
  await dob.fill('2005-01-15')
  await dob.press('Enter')
  await page.keyboard.press('Escape')
  await field('address').locator('textarea').fill('12 MG Road')
  await field('pincode').locator('input').fill('560001')
  await field('hostel_required').getByRole('combobox').or(field('hostel_required').locator('button')).first().click()
  await page.getByRole('option', { name: 'No', exact: true }).click()
  await sleep(200)
  await page.getByRole('button', { name: 'Submit' }).click()
  await sleep(300)
  const flagged = await page.locator('.app-form [data-error]').evaluateAll((els) => els.map((e) => e.dataset.field))
  ok(flagged.join() === 'decl_information_accurate,decl_receive_communications', `all fields filled, declarations unticked: only the declarations block Submit (${flagged.join()})`)
  ok((await formCalls('submit_form')).length === 0, 'no submit request while a declaration is unticked')
  ok(/There are 2 problems/.test(await summaryBox.innerText()), 'error summary shrinks as fields are fixed')

  await field('decl_information_accurate').locator('input[type="checkbox"]').check()
  ok((await field('decl_information_accurate').getAttribute('data-error')) === null, 'ticking a declaration clears its error at once')
  await field('decl_receive_communications').locator('input[type="checkbox"]').check()
  ok((await summaryBox.count()) === 0, 'error summary disappears once everything is fixed')
  await page.getByRole('button', { name: 'Submit' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Submit' }).click()
  await page.getByText('Submitted on 22-12-2026 10:42').waitFor({ timeout: 10000 })
  const sent = (await formCalls('submit_form')).at(-1)?.data || {}
  ok(sent.decl_information_accurate === 1 && sent.decl_receive_communications === 1 && sent.pincode === '560001', 'confirm sends one submit with the declarations ticked')
  ok((await page.getByRole('button', { name: 'Save draft' }).count()) === 0 && await field('city').locator('input').isDisabled(), 'after Submit the form is read-only')

  await fetch(`${base}/__reset_form`)
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto(base + '/form', { waitUntil: 'networkidle' })
  await page.getByText('Application form').waitFor()
  const [c360, p360] = [await box('city'), await box('pincode')]
  ok(p360.y > c360.y && Math.abs(p360.x - c360.x) < 2, 'one column at 360px')
  const sw360 = await page.evaluate(() => document.documentElement.scrollWidth)
  ok(sw360 <= 360, `form has no sideways scroll at 360px (scrollWidth ${sw360})`)
  await page.setViewportSize({ width: 1280, height: 900 })

  const touch = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const phone = await touch.newPage()
  await phone.goto(base + '/form', { waitUntil: 'networkidle' })
  await phone.getByText('Application form').waitFor()
  const phoneSize = await phone.locator('[data-field="city"] input').evaluate((el) => getComputedStyle(el).fontSize)
  ok(phoneSize === '16px', `inputs are 16px on touch screens, no iOS zoom (${phoneSize})`)
  await touch.close()

  ok(problems.length === 0, 'no console warnings/errors or failed requests' + (problems.length ? ':\n      ' + problems.join('\n      ') : ''))
} catch (e) {
  ok(false, 'unexpected error: ' + e.message)
} finally {
  await browser.close()
  await server.close()
}
console.log(`\nResult: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
