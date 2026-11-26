import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Layers, Plus, Check, Minus, Power, Save } from 'lucide-react'
import { useStore, longDate, stampNow } from '../data/store'
import { FEATURES, Feature, Plan } from '../data/seed'
import { money, plural } from '../data/platform'
import { AlertBanner, Button, CardHead, Chip, EmptyState, Field, Input, PageHead, ReasonDialog, Textarea } from '../components/ui'
import { DetailHead, HistoryList, useFrom } from '../components/PlatformBits'

const ONE: Record<string, string> = { branches: 'branch', clients: 'client', 'staff users': 'staff user' }
const limit = (n: number | null, word: string) => n === null ? `Any number of ${word}` : n === 1 ? `1 ${ONE[word] ?? word} only` : `Up to ${n} ${word}`

export default function Plans() {
  const s = useStore()
  const nav = useNavigate()
  return (
    <>
      <PageHead title="Plans" crumb="Plans" sub="What agencies can choose, the monthly price, limits and features. Sample prices — waiting for CORLIVA to confirm." actions={<Button icon={Plus} onClick={() => nav('/plans/new')}>Add a plan</Button>} />
      <div className="grid g-3">{s.plans.map(p => { const on = s.agencies.filter(a => a.planId === p.id && a.status !== 'Closed'); return (
        <button key={p.id} className="card card-pad clickable-row col" style={{ textAlign: 'left', gap: 10, alignItems: 'stretch' }} onClick={() => nav(`/plans/${p.id}`)}>
          <div className="row between"><span className="t-h3">{p.name}</span><Chip tone={p.active ? 'success' : 'neutral'}>{p.active ? 'Offered' : 'Not offered to new agencies'}</Chip></div>
          <div><span className="t-display" style={{ fontSize: 26 }}>{money(p.price)}</span><span className="t-muted"> a month</span></div>
          <div className="t-small col" style={{ gap: 2 }}><span>{limit(p.branches, 'branches')}</span><span>{limit(p.clients, 'clients')}</span><span>{limit(p.users, 'staff users')}</span></div>
          <div className="col" style={{ gap: 4 }}>{FEATURES.map(f => <span key={f.id} className="row t-small" style={{ gap: 6, color: p.features.includes(f.id) ? 'var(--text-primary)' : 'var(--text-muted)' }}>{p.features.includes(f.id) ? <Check size={14} color="var(--status-success)" /> : <Minus size={14} />}{f.name}</span>)}</div>
          <div className="t-caption t-muted">{on.length ? `Used by ${on.map(a => a.name).join(', ')}` : 'No agencies on this plan'}</div>
        </button>) })}</div>
    </>
  )
}

export function PlanDetail() {
  const s = useStore()
  const nav = useNavigate()
  const { id } = useParams()
  const back = useFrom('/plans', 'Plans')
  const isNew = id === 'new'
  const p = isNew ? undefined : s.plan(id ?? '')
  const blank: Plan = { id: '', name: '', price: 0, branches: 1, clients: 25, users: 15, features: ['familyApp'], active: true, history: [] }
  const [f, setF] = useState(() => { const x = p ?? blank; return { name: x.name, price: String(x.price || ''), branches: x.branches === null ? '' : String(x.branches), clients: x.clients === null ? '' : String(x.clients), users: x.users === null ? '' : String(x.users), features: x.features } })
  const [reason, setReason] = useState('')
  const [tried, setTried] = useState(false)
  const [toggling, setToggling] = useState(false)
  if (!isNew && !p) return <div className="card"><EmptyState icon={Layers} tone="info" title="We can’t find that plan" text="It may have a different link." action={<Link className="btn btn-primary" to="/plans">Back to Plans</Link>} /></div>
  const on = p ? s.agencies.filter(a => a.planId === p.id && a.status !== 'Closed') : []
  const num = (v: string) => v.trim() === '' ? null : Number(v)
  const next: Omit<Plan, 'id' | 'active' | 'history'> = { name: f.name.trim(), price: Number(f.price), branches: num(f.branches), clients: num(f.clients), users: num(f.users), features: f.features }
  const lim = (v: number | null) => v === null ? 'no limit' : String(v)
  const diffs: [string, string, string][] = p ? ([
    ['name', p.name, next.name], ['price', money(p.price), money(next.price)], ['branches', lim(p.branches), lim(next.branches)],
    ['clients', lim(p.clients), lim(next.clients)], ['users', lim(p.users), lim(next.users)],
    ['features', p.features.map(x => FEATURES.find(y => y.id === x)?.name).join(', ') || 'none', FEATURES.filter(x => next.features.includes(x.id)).map(x => x.name).join(', ') || 'none'],
  ] as [string, string, string][]).filter(([, a, b]) => a !== b) : []
  const changes = diffs.map(([k, a, b]) => `${k} ${a} → ${b}`)
  const dupName = s.plans.find(x => x.id !== p?.id && x.name.toLowerCase() === next.name.toLowerCase())
  const errs = {
    name: !next.name ? 'Give the plan a name.' : dupName ? 'Another plan has this name.' : '',
    price: !(next.price > 0) ? 'Enter the monthly price.' : '',
    limits: [f.branches, f.clients, f.users].some(v => v.trim() !== '' && !(Number(v) > 0)) ? 'Limits must be numbers above 0 (or empty for no limit).' : '',
    reason: p && on.length && reason.trim().length < 5 ? 'Say why — agencies on this plan are affected.' : '',
    nothing: p && !changes.length ? 'Nothing has changed.' : '',
  }
  const toggleFeature = (ft: Feature) => setF({ ...f, features: f.features.includes(ft) ? f.features.filter(x => x !== ft) : [...f.features, ft] })
  const save = () => {
    setTried(true); if (Object.values(errs).some(Boolean)) return
    const features = FEATURES.map(x => x.id).filter(x => next.features.includes(x))
    if (!p) {
      const nid = next.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now().toString(36).slice(-3)
      s.setPlans(x => [...x, { ...next, features, id: nid, active: true, history: [{ by: s.me.name, at: stampNow(), text: `Plan added at ${money(next.price)} a month.` }] }])
      s.log({ type: 'Plan', action: 'Added plan', record: next.name, after: money(next.price) })
      s.toast(`${next.name} plan added.`); nav(`/plans/${nid}`); return
    }
    const note = `Changed ${changes.join(', ')}${on.length ? ' — applies to each agency from its next renewal' : ''}${reason.trim() ? `: ${reason.trim()}` : ''}`
    s.setPlans(x => x.map(y => y.id === p.id ? { ...y, ...next, features, history: [...y.history, { by: s.me.name, at: stampNow(), text: note }] } : y))
    s.log({ type: 'Plan', action: 'Changed plan', record: p.name, before: diffs.map(([k, a]) => `${k}: ${a}`).join('; '), after: diffs.map(([k, , b]) => `${k}: ${b}`).join('; '), reason: reason.trim() || undefined })
    setReason(''); setTried(false); s.toast(on.length ? `Saved. ${plural(on.length, 'agency', 'agencies')} get the change at their next renewal.` : 'Plan saved.')
  }
  return (
    <>
      <DetailHead back={back} crumb={isNew ? 'Add a plan' : p!.name} title={isNew ? 'Add a plan' : p!.name} chips={p && <Chip tone={p.active ? 'success' : 'neutral'}>{p.active ? 'Offered' : 'Not offered to new agencies'}</Chip>}
        sub={p ? `${money(p.price)} a month · ${on.length ? `used by ${plural(on.length, 'agency', 'agencies')}` : 'no agencies on it'}` : 'New agencies can choose it as soon as it’s saved.'}
        actions={p && <Button variant="secondary" icon={Power} onClick={() => setToggling(true)}>{p.active ? 'Stop offering' : 'Offer again'}</Button>} />
      {tried && Object.values(errs).some(Boolean) && <AlertBanner tone="danger" title="Not saved">{Object.values(errs).filter(Boolean).join(' ')}</AlertBanner>}
      <div className="grid g-main-side" style={{ alignItems: 'start' }}>
        <div className="col" style={{ gap: 16 }}>
          <div className="card"><CardHead title="Price and limits" sub="Leave a limit empty for no limit." /><div className="card-body grid g-2">
            <Field label="Plan name" required><Input value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></Field>
            <Field label="Price a month ($)" required><Input inputMode="decimal" value={f.price} onChange={e => setF({ ...f, price: e.target.value.replace(/[^\d.]/g, '') })} /></Field>
            <Field label="Branches"><Input inputMode="numeric" value={f.branches} placeholder="No limit" onChange={e => setF({ ...f, branches: e.target.value.replace(/\D/g, '') })} /></Field>
            <Field label="Clients"><Input inputMode="numeric" value={f.clients} placeholder="No limit" onChange={e => setF({ ...f, clients: e.target.value.replace(/\D/g, '') })} /></Field>
            <Field label="Staff users (office and caregivers)"><Input inputMode="numeric" value={f.users} placeholder="No limit" onChange={e => setF({ ...f, users: e.target.value.replace(/\D/g, '') })} /></Field>
          </div></div>
          <div className="card"><CardHead title="Features included" sub="An agency can only switch on what its plan includes." /><div className="card-body">{FEATURES.map(ft => (
            <label key={ft.id} className="list-row" style={{ cursor: 'pointer' }}><input type="checkbox" checked={f.features.includes(ft.id)} onChange={() => toggleFeature(ft.id)} style={{ width: 18, height: 18, accentColor: 'var(--action-primary)' }} />
              <div className="grow"><div className="t-medium">{ft.name}</div><div className="t-caption t-muted">{ft.about}</div></div></label>))}</div></div>
          {p && on.length > 0 && <Field label="Reason for the change" required helper="Agencies on this plan see the change from their next renewal. Removing a feature switches it off for them then."><Textarea value={reason} onChange={e => setReason(e.target.value)} placeholder="For example: new yearly prices agreed" /></Field>}
          <div className="row" style={{ justifyContent: 'flex-end' }}><Button icon={Save} onClick={save}>{isNew ? 'Add plan' : 'Save changes'}</Button></div>
        </div>
        <div className="col" style={{ gap: 16 }}>
          {p && <div className="card"><CardHead title="Agencies on this plan" /><div className="card-body">{on.length === 0 ? <div className="t-small t-muted">None.</div> : on.map(a => (
            <Link key={a.id} to={`/agencies/${a.id}?tab=subscription&from=/plans/${p.id}`} className="list-row clickable-row" style={{ color: 'inherit' }}><div className="grow"><div className="t-small t-medium">{a.name}</div><div className="t-caption t-muted">Renews {longDate(a.renews)}</div></div><Chip tone="neutral">{a.status}</Chip></Link>))}</div></div>}
          {p && <div className="card"><CardHead title="History" /><div className="card-body"><HistoryList items={p.history} /></div></div>}
        </div>
      </div>
      {toggling && p && <ReasonDialog title={p.active ? `Stop offering ${p.name}?` : `Offer ${p.name} again?`} text={p.active ? 'New agencies can’t choose it. Agencies already on it keep it until they change plan.' : 'New agencies can choose it again.'} confirm={p.active ? 'Stop offering' : 'Offer again'} onClose={() => setToggling(false)}
        onConfirm={r => { s.setPlans(x => x.map(y => y.id === p.id ? { ...y, active: !y.active, history: [...y.history, { by: s.me.name, at: stampNow(), text: `${p.active ? 'Stopped offering to new agencies' : 'Offered again'}: ${r}` }] } : y)); s.log({ type: 'Plan', action: p.active ? 'Stopped offering plan' : 'Offered plan again', record: p.name, reason: r }); s.toast('Saved.'); setToggling(false) }} />}
    </>
  )
}
