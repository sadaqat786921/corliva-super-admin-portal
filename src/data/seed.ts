// Demo data for the CORLIVA Super Admin (Platform Admin) portal.
// The signed-in person is Nadia Karim, Platform Admin at CORLIVA. She looks after every agency on the platform.
// Royality Home Care is the same agency, with the same people, as in the other portals.
// Everything is relative to "today" so the demo always looks current.

export type Role = 'Agency Admin' | 'Care Coordinator' | 'Care Supervisor' | 'Director of Nursing' | 'HR Officer' | 'Finance Officer' | 'Caregiver' | 'Client / Family'
export interface Note { by: string; at: string; text: string }

export type AgencyStatus = 'Trial' | 'Active' | 'Payment late' | 'Paused' | 'Closed'
export type Feature = 'familyApp' | 'sms' | 'whatsapp' | 'evv' | 'aiAssistant' | 'aiScan' | 'aiWorkload'
export const FEATURES: { id: Feature; name: string; about: string }[] = [
  { id: 'familyApp', name: 'Family app', about: 'Clients and family see visits and send requests' },
  { id: 'sms', name: 'Text messages (SMS)', about: 'Visit reminders and alerts by text' },
  { id: 'whatsapp', name: 'WhatsApp messages', about: 'Visit reminders and alerts on WhatsApp' },
  { id: 'evv', name: 'State EVV connection', about: 'Sends visit check-ins to the state visit-checking system' },
  { id: 'aiAssistant', name: 'AI assistant', about: 'Helps office staff and caregivers draft notes — always checked by a person' },
  { id: 'aiScan', name: 'AI document reading', about: 'Reads uploaded documents and suggests expiry dates' },
  { id: 'aiWorkload', name: 'AI workload check', about: 'Suggests how many hours a new client may need' },
]

export interface Plan { id: string; name: string; price: number; branches: number | null; clients: number | null; users: number | null; features: Feature[]; active: boolean; history: Note[] }
export interface SupportSession { id: string; reason: string; by: string; started: string; ends: string; until: number; endedEarly?: string; told: string }
export interface Agency {
  id: string; name: string; legalName: string; address: string; phone: string; email: string; timezone: string
  status: AgencyStatus; statusReason?: string; planId: string; since: string; renews: string; trialEnds?: string
  branches: string[]; counts: { users: number; caregivers: number; clients: number; family: number }
  setup: { details: boolean; branches: boolean; services: boolean; team: boolean }
  admin: { name: string; email: string; phone: string; status: 'Invited' | 'Active' }
  features: Feature[]; support: SupportSession[]; history: Note[]; lastActive: string
  nextPlan?: { planId: string; from: string }
}
export interface PlatformUser { id: string; agencyId: string; name: string; email: string; role: Role; branch: string; status: 'Invited' | 'Active' | 'Switched off'; lastActive: string; twoStep: boolean; history: Note[] }
export interface SubInvoice { id: string; agencyId: string; planId: string; from: string; to: string; amount: number; sent: string; due: string; paid?: { date: string; method: string; ref: string; by: string }; cancelled?: string }

/** Permission matrix (the BRD says read, create, edit, approve, export and admin are separate permissions). */
export const ACTIONS = ['Read', 'Create', 'Edit', 'Approve', 'Export', 'Admin'] as const
export type Action = typeof ACTIONS[number]
export const AREAS = ['Users and roles', 'Agency settings', 'Referrals', 'Clients', 'Care plans', 'Schedule', 'Visit records', 'Caregiver records', 'Incidents', 'Billing', 'Payroll and pay rates', 'Reports', 'Audit history', 'Family requests'] as const
export type Area = typeof AREAS[number]
export interface PermissionSet { version: number; status: 'Signed off' | 'Draft — waiting for sign-off'; signedBy?: string; signedOn?: string; grid: Record<string, Record<string, Action[]>>; history: Note[] }

export interface Integration { id: string; name: string; about: string; status: 'Connected' | 'Not connected' | 'Waiting for approval' | 'Problem'; detail: string; lastCheck: string; settings: { label: string; value: string }[] }
export interface Failure { id: string; when: string; agencyId: string; channel: 'Email' | 'Text message' | 'WhatsApp' | 'State EVV'; what: string; error: string; tries: number; state: 'Failed' | 'Sent on retry' | 'Gave up' | 'Dealt with'; note?: string }
export interface ErrorLog { id: string; when: string; area: string; message: string; agencyId?: string; count: number; state: 'New' | 'Looked at' }
export interface Backup { id: string; when: string; kind: 'Daily' | 'Weekly'; size: string; state: 'Finished' | 'Failed'; keptUntil: string }
export interface RestoreRequest { id: string; agencyId: string; point: string; reason: string; by: string; at: string; state: 'Waiting for second check' | 'Done' | 'Cancelled' }
export interface AuditEntry { id: string; at: string; actor: string; action: string; record: string; type: string; agencyId?: string; before?: string; after?: string; reason?: string }
export interface Inbox { id: string; title: string; body: string; at: string; read: boolean; link: string; tone: 'danger' | 'warning' | 'info' | 'success' }

const pad = (n: number) => String(n).padStart(2, '0')
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const addDays = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d) }
export const TODAY = addDays(0)
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const stampFor = (dayOffset: number, time: string) => { const d = new Date(); d.setDate(d.getDate() + dayOffset); return `${d.getDate()} ${MON[d.getMonth()]}, ${time}` }

export const ME = { name: 'Nadia Karim', role: 'Platform Admin', email: 'nadia@corliva.app', phone: '(312) 555-0190', initials: 'NK' }
export const PLATFORM = { name: 'CORLIVA', supportEmail: 'support@corliva.app', timezone: 'Central Time' }

export const plans: Plan[] = [
  { id: 'starter', name: 'Starter', price: 149, branches: 1, clients: 25, users: 15, features: ['familyApp'], active: true, history: [] },
  { id: 'standard', name: 'Standard', price: 349, branches: 3, clients: 100, users: 60, features: ['familyApp', 'sms', 'evv'], active: true, history: [] },
  { id: 'plus', name: 'Plus', price: 699, branches: null, clients: 300, users: 200, features: ['familyApp', 'sms', 'whatsapp', 'evv', 'aiAssistant', 'aiScan', 'aiWorkload'], active: true, history: [] },
  { id: 'pilot', name: 'Pilot (old)', price: 99, branches: 1, clients: 15, users: 10, features: ['familyApp'], active: false, history: [{ by: 'Nadia Karim', at: stampFor(-200, '10:00'), text: 'Switched off for new agencies. Agencies already on it keep it until they change plan.' }] },
]

const H = (day: number, text: string, by = 'Nadia Karim'): Note => ({ by, at: stampFor(day, '10:00'), text })
export const agencies: Agency[] = [
  { id: 'a1', name: 'Royality Home Care', legalName: 'Royality Home Care LLC', address: '210 Washington St, Springfield, IL 62701', phone: '(217) 555-0100', email: 'fred@royalityhomecare.com', timezone: 'Central Time',
    status: 'Active', planId: 'standard', since: addDays(-420), renews: addDays(12), branches: ['North Branch', 'South Branch'], counts: { users: 8, caregivers: 14, clients: 13, family: 3 },
    setup: { details: true, branches: true, services: true, team: true }, admin: { name: 'Fred Morgan', email: 'fred@royalityhomecare.com', phone: '(217) 555-0100', status: 'Active' },
    features: ['familyApp', 'sms'], support: [{ id: 'ss1', reason: 'Fred asked for help setting up South Branch services', by: 'Nadia Karim', started: stampFor(-30, '14:00'), ends: stampFor(-30, '15:00'), until: Date.now() - 30 * 86400000, told: 'Fred Morgan' }],
    history: [H(-420, 'Agency added on the Standard plan. Invite sent to Fred Morgan.'), H(-418, 'Fred Morgan finished agency set-up.', 'Fred Morgan'), H(-30, 'Support access opened for 1 hour: Fred asked for help setting up South Branch services.')], lastActive: 'Now' },
  { id: 'a2', name: 'Sunrise Home Health', legalName: 'Sunrise Home Health Inc.', address: '1400 N Lake Shore Dr, Chicago, IL 60610', phone: '(312) 555-0144', email: 'ops@sunrisehomehealth.example', timezone: 'Central Time',
    status: 'Active', planId: 'plus', since: addDays(-300), renews: addDays(26), branches: ['Lakeview', 'Hyde Park', 'Evanston', 'Oak Park'], counts: { users: 41, caregivers: 118, clients: 212, family: 96 },
    setup: { details: true, branches: true, services: true, team: true }, admin: { name: 'Carla Mendes', email: 'carla@sunrisehomehealth.example', phone: '(312) 555-0144', status: 'Active' },
    features: ['familyApp', 'sms', 'whatsapp', 'aiAssistant', 'aiScan'], support: [], history: [H(-300, 'Agency added on the Plus plan.'), H(-60, 'WhatsApp messages switched on.')], lastActive: '5 min ago' },
  { id: 'a3', name: 'Golden Years Care', legalName: 'Golden Years Care LLC', address: '77 Market St, Peoria, IL 61602', phone: '(309) 555-0170', email: 'linda@goldenyearscare.example', timezone: 'Central Time',
    status: 'Trial', planId: 'starter', since: addDays(-6), renews: addDays(24), trialEnds: addDays(24), branches: ['Peoria'], counts: { users: 1, caregivers: 0, clients: 0, family: 0 },
    setup: { details: true, branches: true, services: false, team: false }, admin: { name: 'Linda Park', email: 'linda@goldenyearscare.example', phone: '(309) 555-0170', status: 'Active' },
    features: ['familyApp'], support: [], history: [H(-6, 'Agency added on a 30-day trial of Starter. Invite sent to Linda Park.'), H(-5, 'Linda Park set up her account.', 'Linda Park')], lastActive: '2 days ago' },
  { id: 'a4', name: 'Harbor Care Partners', legalName: 'Harbor Care Partners LLC', address: '9 Harbor Way, Milwaukee, WI 53202', phone: '(414) 555-0123', email: 'admin@harborcare.example', timezone: 'Central Time',
    status: 'Payment late', statusReason: 'Subscription invoice SUB-1044 is 18 days late', planId: 'standard', since: addDays(-210), renews: addDays(12), branches: ['Downtown', 'Bay View'], counts: { users: 19, caregivers: 52, clients: 74, family: 20 },
    setup: { details: true, branches: true, services: true, team: true }, admin: { name: 'Marcus Lee', email: 'marcus@harborcare.example', phone: '(414) 555-0123', status: 'Active' },
    features: ['familyApp', 'sms', 'evv'], support: [], history: [H(-210, 'Agency added on the Standard plan.'), H(-4, 'Reminder sent to Marcus Lee about invoice SUB-1044.')], lastActive: '1 hour ago' },
  { id: 'a5', name: 'Maple Senior Services', legalName: 'Maple Senior Services Ltd', address: '400 Maple Ave, Madison, WI 53703', phone: '(608) 555-0188', email: 'office@maplesenior.example', timezone: 'Central Time',
    status: 'Paused', statusReason: 'Agency asked to pause while they move offices', planId: 'starter', since: addDays(-150), renews: addDays(15), branches: ['Madison'], counts: { users: 6, caregivers: 11, clients: 18, family: 4 },
    setup: { details: true, branches: true, services: true, team: true }, admin: { name: 'Helen Novak', email: 'helen@maplesenior.example', phone: '(608) 555-0188', status: 'Active' },
    features: ['familyApp'], support: [], history: [H(-150, 'Agency added on the Starter plan.'), H(-9, 'Paused: agency asked to pause while they move offices. Nobody can sign in; all records kept.')], lastActive: '9 days ago' },
  { id: 'a6', name: 'Evergreen Home Aides', legalName: 'Evergreen Home Aides LLC', address: '15 Pine St, Rockford, IL 61101', phone: '(815) 555-0102', email: 'contact@evergreenaides.example', timezone: 'Central Time',
    status: 'Closed', statusReason: 'Agency stopped trading', planId: 'pilot', since: addDays(-700), renews: addDays(-90), branches: ['Rockford'], counts: { users: 4, caregivers: 9, clients: 0, family: 0 },
    setup: { details: true, branches: true, services: true, team: true }, admin: { name: 'Paul Grant', email: 'paul@evergreenaides.example', phone: '(815) 555-0102', status: 'Active' },
    features: [], support: [], history: [H(-700, 'Agency added on the Pilot plan.'), H(-90, 'Closed: agency stopped trading. Records kept read-only for the agreed time.')], lastActive: '3 months ago' },
]

const U = (id: string, agencyId: string, name: string, email: string, role: Role, branch: string, status: PlatformUser['status'], lastActive: string, twoStep = true): PlatformUser => ({ id, agencyId, name, email, role, branch, status, lastActive, twoStep, history: [] })
export const users: PlatformUser[] = [
  // Royality Home Care — the same office team as the Agency Admin portal
  U('u0', 'a1', 'Fred Morgan', 'fred@royalityhomecare.com', 'Agency Admin', 'All branches', 'Active', 'Now'),
  U('u1', 'a1', 'Aisha Rahman', 'aisha@royalityhomecare.com', 'Care Coordinator', 'North Branch', 'Active', '5 min ago'),
  U('u2', 'a1', 'Michael Brooks', 'michael@royalityhomecare.com', 'Care Supervisor', 'All branches', 'Active', '12 min ago'),
  U('u3', 'a1', 'Lena Ortiz', 'lena@royalityhomecare.com', 'HR Officer', 'North Branch', 'Active', '1 hour ago'),
  U('u4', 'a1', 'Omar Haddad', 'omar@royalityhomecare.com', 'Finance Officer', 'All branches', 'Active', 'Yesterday'),
  U('u5', 'a1', 'Daniel Reed', 'daniel@royalityhomecare.com', 'Care Coordinator', 'South Branch', 'Invited', 'Invite sent', false),
  U('u6', 'a1', 'Priya Shah', 'priya@royalityhomecare.com', 'Care Supervisor', 'South Branch', 'Active', '2 hours ago'),
  U('u7', 'a1', 'Tom Walsh', 'tom@royalityhomecare.com', 'Care Coordinator', 'North Branch', 'Switched off', '3 weeks ago'),
  U('u20', 'a2', 'Carla Mendes', 'carla@sunrisehomehealth.example', 'Agency Admin', 'All branches', 'Active', '5 min ago'),
  U('u21', 'a2', 'James Okoro', 'james@sunrisehomehealth.example', 'Director of Nursing', 'All branches', 'Active', '30 min ago'),
  U('u22', 'a2', 'Mei Tanaka', 'mei@sunrisehomehealth.example', 'Finance Officer', 'All branches', 'Active', 'Today'),
  U('u23', 'a2', 'Rita Gomez', 'rita@sunrisehomehealth.example', 'Care Coordinator', 'Evanston', 'Active', 'Today', false),
  U('u30', 'a3', 'Linda Park', 'linda@goldenyearscare.example', 'Agency Admin', 'All branches', 'Active', '2 days ago'),
  U('u40', 'a4', 'Marcus Lee', 'marcus@harborcare.example', 'Agency Admin', 'All branches', 'Active', '1 hour ago'),
  U('u41', 'a4', 'Sara Ahmed', 'sara@harborcare.example', 'HR Officer', 'Downtown', 'Active', 'Today'),
  U('u50', 'a5', 'Helen Novak', 'helen@maplesenior.example', 'Agency Admin', 'All branches', 'Active', '9 days ago'),
  U('u60', 'a6', 'Paul Grant', 'paul@evergreenaides.example', 'Agency Admin', 'All branches', 'Switched off', '3 months ago'),
]

/* ---- Subscription invoices. CORLIVA doesn't take payments: money arrives by bank and is recorded here. ---- */
const monthBack = (k: number, end = 0) => addDays(-30 * k + end)
export const subInvoices: SubInvoice[] = (() => {
  const out: SubInvoice[] = []; let n = 1000
  const rows: [string, string, number, 'paid' | 'late' | 'due' | 'none'][] = [['a1', 'standard', 349, 'paid'], ['a2', 'plus', 699, 'paid'], ['a4', 'standard', 349, 'late'], ['a5', 'starter', 149, 'paid']]
  for (let k = 3; k >= 1; k--) for (const [agencyId, planId, amount, last] of rows) {
    n += 1
    const inv: SubInvoice = { id: 'SUB-' + n, agencyId, planId, from: monthBack(k), to: monthBack(k - 1, -1), amount, sent: monthBack(k), due: monthBack(k, 14) }
    if (!(k === 1 && last === 'late')) inv.paid = { date: monthBack(k, 9), method: 'Bank transfer', ref: 'BANK-' + (7000 + n), by: 'Nadia Karim' }
    out.push(inv)
  }
  // Harbor's is the one that's late; make its number match the agency note
  const late = out.find(i => i.agencyId === 'a4' && !i.paid)!; late.id = 'SUB-1044'; late.due = addDays(-18); late.sent = addDays(-32)
  // Royality's next invoice is waiting to be paid (not due yet)
  out.push({ id: 'SUB-1045', agencyId: 'a1', planId: 'standard', from: addDays(12), to: addDays(41), amount: 349, sent: addDays(-2), due: addDays(12) })
  return out
})()

/* ---- Default permissions for each role (copied to every new agency). Needs stakeholder sign-off (BRD 6). ---- */
const all: Action[] = ['Read', 'Create', 'Edit', 'Approve', 'Export', 'Admin']
const g = (spec: Record<string, string>): Record<string, Action[]> => Object.fromEntries(AREAS.map(a => [a, (spec[a] ?? '').split('').map(ch => ({ R: 'Read', C: 'Create', E: 'Edit', A: 'Approve', X: 'Export', M: 'Admin' } as Record<string, Action>)[ch]).filter(Boolean)]))
export const permissions: PermissionSet = {
  version: 3, status: 'Signed off', signedBy: 'Fred Morgan (Royality Home Care)', signedOn: addDays(-40),
  grid: {
    'Agency Admin': Object.fromEntries(AREAS.map(a => [a, a === 'Visit records' ? ['Read', 'Export'] : a === 'Audit history' ? ['Read', 'Export'] : all])) as Record<string, Action[]>,
    'Care Coordinator': g({ Referrals: 'RCEX', Clients: 'RCE', 'Care plans': 'RCE', Schedule: 'RCEX', 'Visit records': 'R', 'Caregiver records': 'R', Incidents: 'RC', 'Family requests': 'RCEA', Reports: 'RX' }),
    'Care Supervisor': g({ Clients: 'R', 'Care plans': 'RA', Schedule: 'RE', 'Visit records': 'REA', 'Caregiver records': 'RA', Incidents: 'RCEA', Reports: 'RX' }),
    'Director of Nursing': g({ Clients: 'RE', 'Care plans': 'RA', Schedule: 'RE', 'Visit records': 'REA', 'Caregiver records': 'REA', Incidents: 'RCEA', Reports: 'RX', 'Audit history': 'R' }),
    'HR Officer': g({ 'Caregiver records': 'RCEAX', Schedule: 'R', Reports: 'RX' }),
    'Finance Officer': g({ 'Visit records': 'R', Billing: 'RCEAX', 'Payroll and pay rates': 'RCEAX', Clients: 'R', Reports: 'RX' }),
    Caregiver: g({ 'Visit records': 'RCE', Schedule: 'R', Incidents: 'RC' }),
    'Client / Family': g({ Schedule: 'R', 'Care plans': 'R', 'Family requests': 'RC' }),
  },
  history: [{ by: 'Nadia Karim', at: stampFor(-40, '16:00'), text: 'Version 3 signed off by Fred Morgan (Royality Home Care). Director of Nursing added.' }],
}

export const integrations: Integration[] = [
  { id: 'email', name: 'Email', about: 'Invites, password resets and alerts', status: 'Connected', detail: 'Sending from noreply@corliva.app · domain checked', lastCheck: stampFor(0, '07:00'), settings: [{ label: 'Sender', value: 'CORLIVA <noreply@corliva.app>' }, { label: 'Domain', value: 'corliva.app — checked' }, { label: 'Templates', value: '9 approved' }] },
  { id: 'sms', name: 'Text messages (SMS)', about: 'Visit reminders and alerts by text', status: 'Connected', detail: 'Sender number (312) 555-0111', lastCheck: stampFor(0, '07:00'), settings: [{ label: 'Sender number', value: '(312) 555-0111' }] },
  { id: 'whatsapp', name: 'WhatsApp', about: 'Visit reminders and alerts on WhatsApp', status: 'Waiting for approval', detail: 'Message templates sent to WhatsApp for approval', lastCheck: stampFor(-1, '12:00'), settings: [{ label: 'Business account', value: 'CORLIVA Care' }, { label: 'Templates', value: '4 waiting for approval' }] },
  { id: 'evv', name: 'State EVV connection', about: 'Sends visit check-ins to the state visit-checking system', status: 'Problem', detail: 'Last 2 sends from Harbor Care Partners were refused', lastCheck: stampFor(0, '06:00'), settings: [{ label: 'States', value: 'Illinois, Wisconsin' }] },
  { id: 'ai', name: 'AI provider', about: 'Used by the AI assistant, document reading and workload check', status: 'Connected', detail: 'Approved provider · names and addresses removed before sending', lastCheck: stampFor(0, '07:00'), settings: [{ label: 'Data it may see', value: 'Visit notes and uploaded documents, without names or addresses' }, { label: 'Kept by the provider', value: 'Nothing — not stored or used for training' }, { label: 'Every result', value: 'Checked by a person before it is saved' }] },
]

export const failures: Failure[] = [
  { id: 'fl1', when: stampFor(0, '06:12'), agencyId: 'a4', channel: 'State EVV', what: 'Visit check-in for 25 Nov', error: 'State system refused: caregiver ID not registered', tries: 3, state: 'Gave up' },
  { id: 'fl2', when: stampFor(0, '06:14'), agencyId: 'a4', channel: 'State EVV', what: 'Visit check-in for 25 Nov', error: 'State system refused: caregiver ID not registered', tries: 3, state: 'Gave up' },
  { id: 'fl3', when: stampFor(-1, '18:40'), agencyId: 'a1', channel: 'Email', what: 'Invite to Daniel Reed', error: 'Mailbox full', tries: 1, state: 'Failed' },
  { id: 'fl4', when: stampFor(-1, '08:02'), agencyId: 'a2', channel: 'Text message', what: 'Visit reminder to a family member', error: 'Phone number not in service', tries: 3, state: 'Gave up' },
  { id: 'fl5', when: stampFor(-2, '09:30'), agencyId: 'a2', channel: 'Email', what: 'Password reset', error: 'Temporary problem at the receiving server', tries: 2, state: 'Sent on retry' },
]
export const errors: ErrorLog[] = [
  { id: 'er1', when: stampFor(0, '09:05'), area: 'Reports', message: 'A report took longer than 30 seconds to load', agencyId: 'a2', count: 3, state: 'New' },
  { id: 'er2', when: stampFor(-1, '14:20'), area: 'Document upload', message: 'Upload stopped part way (file over 10 MB)', agencyId: 'a1', count: 1, state: 'Looked at' },
  { id: 'er3', when: stampFor(-1, '11:02'), area: 'Sign in', message: 'Security code text was slow to arrive', count: 7, state: 'New' },
]
export const backups: Backup[] = [0, 1, 2, 3, 4, 5, 6].map(k => ({ id: 'bk' + k, when: stampFor(-k, '02:00'), kind: k === 3 ? 'Weekly' : 'Daily', size: `${(4.2 - k * 0.01).toFixed(2)} GB`, state: k === 5 ? 'Failed' : 'Finished', keptUntil: addDays(-k + (k === 3 ? 90 : 35)) }))
export const restores: RestoreRequest[] = []

/** Platform security and retention rules. Retention must be approved before going live (AUD-06). */
export const security = { sessionMins: 30, rememberDays: 14, minPassword: 8, lockAfter: 5, twoStepFor: ['Agency Admin', 'Care Coordinator', 'Care Supervisor', 'Director of Nursing', 'HR Officer', 'Finance Officer', 'Caregiver', 'Client / Family'] as Role[], codeBy: 'Text message' }
export const retention = { status: 'Waiting for approval' as 'Waiting for approval' | 'Approved', approvedBy: '', rules: [
  { what: 'Client care records and visits', keep: '7 years after care ends' },
  { what: 'Caregiver records and documents', keep: '5 years after they leave' },
  { what: 'Invoices, payments and payroll exports', keep: '7 years' },
  { what: 'Audit history', keep: '7 years' },
  { what: 'Closed agencies', keep: 'Read-only for 7 years, then removed with notice' },
] }
export const environments = [
  { name: 'Live', about: 'Real agencies and real people', data: 'Real records', url: 'app.corliva.app', version: '2.14.0', updated: stampFor(-3, '22:00') },
  { name: 'Test', about: 'For trying changes before they go live', data: 'Made-up records only — never real people', url: 'test.corliva.app', version: '2.15.0 (being tested)', updated: stampFor(-1, '17:30') },
]

export const audit: AuditEntry[] = [
  { id: 'au1', at: stampFor(-2, '10:15'), actor: 'Nadia Karim', action: 'Added agency', record: 'Golden Years Care', type: 'Agency', agencyId: 'a3', after: 'Trial · Starter' },
  { id: 'au2', at: stampFor(-4, '11:00'), actor: 'Nadia Karim', action: 'Sent payment reminder', record: 'SUB-1044', type: 'Subscription', agencyId: 'a4' },
  { id: 'au3', at: stampFor(-9, '09:40'), actor: 'Nadia Karim', action: 'Paused agency', record: 'Maple Senior Services', type: 'Agency', agencyId: 'a5', before: 'Active', after: 'Paused', reason: 'Agency asked to pause while they move offices' },
  { id: 'au4', at: stampFor(-30, '14:00'), actor: 'Nadia Karim', action: 'Opened support access (1 hour)', record: 'Royality Home Care', type: 'Support access', agencyId: 'a1', reason: 'Fred asked for help setting up South Branch services' },
  { id: 'au5', at: stampFor(-40, '16:00'), actor: 'Nadia Karim', action: 'Recorded sign-off of permissions', record: 'Version 3', type: 'Permissions', after: 'Signed off by Fred Morgan (Royality Home Care)' },
  { id: 'au6', at: stampFor(-60, '15:30'), actor: 'Nadia Karim', action: 'Switched on WhatsApp messages', record: 'Sunrise Home Health', type: 'Features', agencyId: 'a2' },
  { id: 'au7', at: stampFor(-90, '10:00'), actor: 'Nadia Karim', action: 'Closed agency', record: 'Evergreen Home Aides', type: 'Agency', agencyId: 'a6', before: 'Active', after: 'Closed', reason: 'Agency stopped trading' },
]
export const inbox: Inbox[] = [
  { id: 'n1', title: 'Subscription payment is late', body: 'Harbor Care Partners · SUB-1044', at: '2 hours ago', read: false, link: '/subscriptions', tone: 'danger' },
  { id: 'n2', title: 'State EVV sends are failing', body: 'Harbor Care Partners', at: 'Today', read: false, link: '/integrations', tone: 'danger' },
  { id: 'n3', title: 'Last Tuesday’s backup failed', body: 'The next one finished', at: '5 days ago', read: true, link: '/system', tone: 'warning' },
  { id: 'n4', title: 'Golden Years Care is still setting up', body: '2 of 4 steps done', at: 'Yesterday', read: false, link: '/agencies/a3', tone: 'info' },
]
