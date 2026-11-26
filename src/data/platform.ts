// Small helpers shared by the Super Admin screens.
import type { Agency, AgencyStatus, Plan, SubInvoice, Failure, Integration } from './seed'
import { TODAY, addDays } from './seed'
import type { ChipTone } from '../components/ui'

export const money = (n: number) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const daysBetween = (a: string, b: string) => Math.round((new Date(b + 'T00:00').getTime() - new Date(a + 'T00:00').getTime()) / 86400000)
export const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`

export const statusTone: Record<AgencyStatus, ChipTone> = { Trial: 'info', Active: 'success', 'Payment late': 'danger', Paused: 'warning', Closed: 'neutral' }
export const STATUS_ABOUT: Record<AgencyStatus, string> = {
  Trial: 'Trying CORLIVA free until the trial ends',
  Active: 'Using CORLIVA on a paid plan',
  'Payment late': 'Still working, but a subscription invoice is late',
  Paused: 'Nobody can sign in; every record is kept',
  Closed: 'No longer a customer; records kept read-only',
}

export type InvState = 'Waiting for payment' | 'Late' | 'Paid' | 'Cancelled'
export const invState = (i: SubInvoice): InvState => i.cancelled ? 'Cancelled' : i.paid ? 'Paid' : i.due < TODAY ? 'Late' : 'Waiting for payment'
export const invTone: Record<InvState, ChipTone> = { 'Waiting for payment': 'info', Late: 'danger', Paid: 'success', Cancelled: 'neutral' }
export const daysLate = (i: SubInvoice) => Math.max(0, daysBetween(i.due, TODAY))

export const setupSteps = [
  { id: 'details', label: 'Agency details' },
  { id: 'branches', label: 'Branches' },
  { id: 'services', label: 'Services' },
  { id: 'team', label: 'Invite the team' },
] as const
export const setupDone = (a: Agency) => setupSteps.filter(st => a.setup[st.id]).length

/** Usage against the plan's limits (null = no limit). */
export const usage = (a: Agency, p?: Plan) => p ? [
  { label: 'Branches', used: a.branches.length, limit: p.branches },
  { label: 'Clients', used: a.counts.clients, limit: p.clients },
  { label: 'Office and care staff users', used: a.counts.users + a.counts.caregivers, limit: p.users },
] : []
export const overLimit = (a: Agency, p?: Plan) => usage(a, p).filter(u => u.limit !== null && u.used > u.limit)

/** Whether a feature can be switched on: it must be in the plan and its connection must be working. */
export const featureBlock = (a: Agency, p: Plan | undefined, feature: string, ints: Integration[]): string => {
  if (a.status === 'Closed') return 'This agency is closed.'
  if (!p?.features.includes(feature as never)) return `Not included in the ${p?.name ?? ''} plan.`
  const need: Record<string, string> = { sms: 'sms', whatsapp: 'whatsapp', evv: 'evv', aiAssistant: 'ai', aiScan: 'ai', aiWorkload: 'ai' }
  const conn = need[feature] && ints.find(i => i.id === need[feature])
  if (conn && (conn.status === 'Not connected' || conn.status === 'Waiting for approval')) return `${conn.name} is ${conn.status.toLowerCase()}.`
  return ''
}

import type { SupportSession } from './seed'
export const supportOpen = (x: SupportSession) => !x.endedEarly && x.until > Date.now()
export const failureOpen = (f: Failure) => f.state === 'Failed' || f.state === 'Gave up'
export const intTone: Record<Integration['status'], ChipTone> = { Connected: 'success', 'Not connected': 'neutral', 'Waiting for approval': 'warning', Problem: 'danger' }

export const in30 = addDays(30)

export function downloadCsv(name: string, head: string[], rows: (string | number)[][]) {
  const esc = (v: string | number) => { const t = String(v ?? ''); return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t }
  const csv = [head, ...rows].map(r => r.map(esc).join(',')).join('\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  const a = document.createElement('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
}
