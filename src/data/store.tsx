import { createContext, useCallback, useContext, useEffect, useState, ReactNode, Dispatch, SetStateAction } from 'react'
import * as seed from './seed'
import type { AuditEntry, Agency, PlatformUser } from './seed'

export type Tone = 'success' | 'danger' | 'info' | 'warning'
interface Toast { id: number; text: string; tone: Tone }

const ss = {
  get(k: string) { try { return sessionStorage.getItem(k) } catch { return null } },
  set(k: string, v: string) { try { sessionStorage.setItem(k, v) } catch { /* ignore */ } },
  del(k: string) { try { sessionStorage.removeItem(k) } catch { /* ignore */ } },
}
const DATA_PREFIX = 'corliva.sa.data.'

/** useState that is saved in sessionStorage, so demo changes survive a page refresh. */
function usePersist<T>(key: string, init: T): [T, Dispatch<SetStateAction<T>>] {
  const [v, setV] = useState<T>(() => {
    const raw = ss.get(DATA_PREFIX + key)
    if (raw) { try { return JSON.parse(raw) as T } catch { /* ignore */ } }
    return init
  })
  useEffect(() => { ss.set(DATA_PREFIX + key, JSON.stringify(v)) }, [key, v])
  return [v, setV]
}

/** Clears every saved demo change and reloads the original sample data. Keeps the user signed in. */
export function resetDemoData() {
  try { Object.keys(sessionStorage).filter(k => k.startsWith(DATA_PREFIX)).forEach(k => sessionStorage.removeItem(k)) } catch { /* ignore */ }
  window.location.reload()
}

export const stampNow = () => { const d = new Date(); return `${d.getDate()} ${d.toLocaleDateString('en-US', { month: 'short' })}, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` }

function useStoreValue() {
  const [signedIn, setSignedIn] = useState(ss.get('corliva.sa.auth') === '1')
  const [me, setMe] = usePersist('me', seed.ME)
  const [agencies, setAgencies] = usePersist('agencies', seed.agencies)
  const [users, setUsers] = usePersist('users', seed.users)
  const [plans, setPlans] = usePersist('plans', seed.plans)
  const [subInvoices, setSubInvoices] = usePersist('subInvoices', seed.subInvoices)
  const [permissions, setPermissions] = usePersist('permissions', seed.permissions)
  const [permissionVersions, setPermissionVersions] = usePersist<seed.PermissionSet[]>('permissionVersions', [])
  const [integrations, setIntegrations] = usePersist('integrations', seed.integrations)
  const [failures, setFailures] = usePersist('failures', seed.failures)
  const [errors, setErrors] = usePersist('errors', seed.errors)
  const [restores, setRestores] = usePersist('restores', seed.restores)
  const [security, setSecurity] = usePersist('security', seed.security)
  const [retention, setRetention] = usePersist('retention', seed.retention)
  const [audit, setAudit] = usePersist('audit', seed.audit)
  const [inbox, setInbox] = usePersist('inbox', seed.inbox)
  const [toasts, setToasts] = useState<Toast[]>([])

  const toast = useCallback((text: string, tone: Tone = 'success') => {
    const id = Date.now() + Math.random()
    setToasts(t => [...t, { id, text, tone }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3600)
  }, [])

  /** Every change is kept in Audit history (AUD-01, AUD-02). Audit history can't be changed. */
  const log = useCallback((e: Omit<AuditEntry, 'id' | 'at' | 'actor'>) => {
    setAudit(a => [{ id: 'au' + Date.now() + Math.random(), at: stampNow(), actor: seed.ME.name, ...e }, ...a])
  }, [setAudit])

  const agency = (id: string) => agencies.find(a => a.id === id)
  const plan = (id: string) => plans.find(p => p.id === id)
  /** Change an agency, write a line in its history and in Audit history. */
  const changeAgency = (id: string, patch: (a: Agency) => Partial<Agency>, note: string, audit: Omit<AuditEntry, 'id' | 'at' | 'actor' | 'agencyId' | 'record'> & { record?: string }) => {
    const a = agencies.find(x => x.id === id); if (!a) return
    setAgencies(list => list.map(x => x.id === id ? { ...x, ...patch(x), history: [...x.history, { by: seed.ME.name, at: stampNow(), text: note }] } : x))
    log({ record: a.name, agencyId: id, ...audit })
  }
  const changeUser = (id: string, patch: Partial<PlatformUser>, note: string, audit: Omit<AuditEntry, 'id' | 'at' | 'actor' | 'agencyId' | 'record' | 'type'>) => {
    const u = users.find(x => x.id === id); if (!u) return
    setUsers(list => list.map(x => x.id === id ? { ...x, ...patch, history: [...x.history, { by: seed.ME.name, at: stampNow(), text: note }] } : x))
    log({ type: 'User', record: `${u.name} (${agencies.find(a => a.id === u.agencyId)?.name ?? ''})`, agencyId: u.agencyId, ...audit })
  }

  const signIn = () => { setSignedIn(true); ss.set('corliva.sa.auth', '1') }
  const signOut = () => { setSignedIn(false); ss.del('corliva.sa.auth') }

  return {
    signedIn, signIn, signOut, me, setMe,
    agencies, setAgencies, agency, changeAgency, users, setUsers, changeUser, plans, setPlans, plan,
    subInvoices, setSubInvoices, permissions, setPermissions, permissionVersions, setPermissionVersions,
    integrations, setIntegrations, failures, setFailures, errors, setErrors, backups: seed.backups, restores, setRestores,
    security, setSecurity, retention, setRetention, environments: seed.environments,
    audit, log, inbox, setInbox, toasts, toast,
  }
}

export type Store = ReturnType<typeof useStoreValue>
const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const value = useStoreValue()
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useStore must be used inside StoreProvider')
  return v
}

export const fmtDate = (isoDate: string, opts: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }) => {
  if (!isoDate) return ''
  const [y, m, d] = isoDate.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-US', opts)
}
export const longDate = (d: string) => fmtDate(d, { day: 'numeric', month: 'short', year: 'numeric' })
/** Shows a stored note time: ISO dates become "12 Nov", stamps are shown as they are. */
export const showAt = (at: string) => /^\d{4}-\d\d-\d\d$/.test(at) ? fmtDate(at, { day: 'numeric', month: 'short' }) : at
