// Mock Frappe backend for the template tests: answers /api/v2/method/myapp.api.* with the
// response shapes the templates expect, and records every call for the e2e assertions.
const units = [
  { label: 'North-1', value: 'North-1', region: 'North' },
  { label: 'North-2', value: 'North-2', region: 'North' },
  { label: 'South-1', value: 'South-1', region: 'South' },
]
const row = (i) => ({ name: `SR-${String(i).padStart(4, '0')}`, subject: `Request ${i}`, region: 'North', unit: 'North-1', status: i % 2 ? 'Open' : 'Pending', due_date: `2026-11-0${1 + (i % 9)}`, creation: '2026-11-01' })
export const calls = []

// form-design: one stored form; full_name / gender / mobile are frozen (come from another record)
const DECLS = ['decl_information_accurate', 'decl_receive_communications']
const freshForm = () => ({ values: { full_name: 'Asha Rao', gender: 'Female', mobile: '9000044101', nationality: 'Indian' }, locked: ['full_name', 'gender', 'mobile'], submitted: false, submitted_on: '' })
let form = freshForm()
const readBody = (req) => new Promise((resolve) => { let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => { try { resolve(JSON.parse(b || '{}')) } catch { resolve({}) } }) })
const fail = (res, message) => { res.statusCode = 417; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ exc_type: 'ValidationError', _server_messages: JSON.stringify([JSON.stringify({ message })]) })) }

export function mockApi() {
  const handler = (req, res, next) => {
    if (req.url === '/__calls') { res.setHeader('Content-Type', 'application/json'); return res.end(JSON.stringify(calls)) }
    if (req.url === '/__reset_form') { form = freshForm(); return res.end('{}') }
    if (!req.url.startsWith('/api/v2/method/myapp.api.')) return next()
    const url = new URL(req.url, 'http://x')
    const m = url.pathname.split('.').pop()
    if (req.method === 'POST' && (m === 'save_draft' || m === 'submit_form')) {
      return readBody(req).then((body) => {
        const data = body.data || {}
        calls.push({ method: m, data })
        // like form_api.py: frozen fields are ignored, declarations are checked on submit
        for (const [k, v] of Object.entries(data)) if (!form.locked.includes(k)) form.values[k] = v
        if (m === 'submit_form' && !DECLS.every((d) => form.values[d])) return fail(res, 'Please accept all the declarations.')
        if (m === 'submit_form') Object.assign(form, { submitted: true, submitted_on: '22-12-2026 10:42' })
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ data: form }))
      })
    }
    calls.push({ method: m, filters: url.searchParams.get('filters'), start: url.searchParams.get('start') })
    let data
    if (m === 'get_filter_options') data = { regions: [{ label: 'North', value: 'North' }, { label: 'South', value: 'South' }], units, statuses: ['Open', 'Pending', 'Completed'].map((s) => ({ label: s, value: s })) }
    else if (m === 'get_dashboard') data = { as_of: '2026-11-26 10:42:00', kpis: { total: 1240, completion_rate: 92.4, pending: 38, overdue: 6 }, by_status: [{ status: 'Completed', count: 1146 }, { status: 'Pending', count: 38 }, { status: 'Open', count: 56 }], by_unit: units.map((u, i) => ({ unit: u.value, count: 500 - i * 120 })), action_rows: [1, 2, 3].map(row), action_total: 6, can_export: true }
    else if (m === 'get_form') data = form
    else if (m === 'get_drilldown') { const start = +(url.searchParams.get('start') || 0); data = { rows: Array.from({ length: 50 }, (_, i) => row(start + i + 1)), total: 120 } }
    else { res.statusCode = 404; return res.end('{}') }
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ data }))
  }
  return { name: 'mock-api', configureServer(s) { s.middlewares.use(handler) }, configurePreviewServer(s) { s.middlewares.use(handler) } }
}
