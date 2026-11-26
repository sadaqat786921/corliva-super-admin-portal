import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Building2, Plus, Search, PauseCircle, PlayCircle, XCircle, Pencil, Mail, Send, CheckCircle2, Circle, Eye, Layers, CalendarPlus, UserPlus, ChevronRight, Lock } from 'lucide-react'
import { useStore, fmtDate, longDate, stampNow } from '../data/store'
import { Agency, AgencyStatus, FEATURES, Feature, PlatformUser, SubInvoice, TODAY, addDays } from '../data/seed'
import { STATUS_ABOUT, daysBetween, featureBlock, invState, invTone, money, overLimit, plural, setupDone, setupSteps, statusTone, supportOpen, usage } from '../data/platform'
import { AlertBanner, Button, CardHead, Chip, EmptyState, Field, Input, Modal, PageHead, Pager, ReasonDialog, Select, Tabs, Textarea, Toggle, usePaged } from '../components/ui'
import { DetailHead, HistoryList, useFrom } from '../components/PlatformBits'

const TABS: ('All' | AgencyStatus)[] = ['All', 'Active', 'Trial', 'Payment late', 'Paused', 'Closed']
const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim())
const TIMEZONES = ['Eastern Time', 'Central Time', 'Mountain Time', 'Pacific Time', 'Alaska Time', 'Hawaii Time']

export default function Agencies() {
  const s = useStore()
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const tab = (TABS.find(t => t === params.get('status')) ?? 'All') as typeof TABS[number]
  const [q, setQ] = useState('')
  const list = s.agencies.filter(a => (tab === 'All' || a.status === tab) && (!q.trim() || (a.name + ' ' + a.admin.name).toLowerCase().includes(q.trim().toLowerCase())))
  const pg = usePaged(list, 10)
  return (
    <>
      <PageHead title="Agencies" crumb="Agencies" sub="Every home care agency on CORLIVA. Open one to see its set-up, people, subscription and features." actions={<Button icon={Plus} onClick={() => nav('/agencies/new')}>Add an agency</Button>} />
      <div className="card">
        <div style={{ padding: '0 16px' }}><Tabs value={tab} onChange={t => setParams(t === 'All' ? {} : { status: t })} tabs={TABS.map(t => ({ id: t, label: t, count: t === 'All' ? s.agencies.length : s.agencies.filter(a => a.status === t).length }))} /></div>
        <div className="toolbar"><div className="search"><Search /><input aria-label="Search agencies" placeholder="Search by agency or Agency Admin" value={q} onChange={e => setQ(e.target.value)} /></div>
          {tab !== 'All' && <span className="t-small t-muted">{STATUS_ABOUT[tab]}.</span>}</div>
        {list.length === 0 ? <EmptyState icon={Building2} tone="info" title="No agencies here" text="Try another tab or search." /> : (
          <div className="table-wrap"><table className="tbl">
            <thead><tr><th>Agency</th><th>Status</th><th>Plan</th><th className="num">Branches</th><th className="num">Clients</th><th className="num">Staff users</th><th>Set-up</th><th>Renews</th><th>Last used</th></tr></thead>
            <tbody>{pg.slice.map(a => (
              <tr key={a.id} className="clickable" onClick={() => nav(`/agencies/${a.id}?from=/agencies${tab !== 'All' ? `?status=${encodeURIComponent(tab)}` : ''}`)}>
                <td><div className="t-medium">{a.name}</div><div className="t-caption t-muted">{a.admin.name} · Agency Admin</div></td>
                <td><Chip tone={statusTone[a.status]}>{a.status}</Chip></td>
                <td>{s.plan(a.planId)?.name}</td>
                <td className="num">{a.branches.length}</td><td className="num">{a.counts.clients}</td><td className="num">{a.counts.users + a.counts.caregivers}</td>
                <td>{setupDone(a) === 4 ? <Chip tone="success">Done</Chip> : <Chip tone="warning">{setupDone(a)} of 4</Chip>}</td>
                <td className="t-small">{a.status === 'Closed' ? '—' : a.status === 'Trial' ? `Trial ends ${fmtDate(a.trialEnds ?? '', { day: 'numeric', month: 'short' })}` : fmtDate(a.renews, { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                <td className="t-small t-muted">{a.lastActive}</td>
              </tr>))}</tbody>
          </table></div>)}
        <Pager {...pg.pager} />
      </div>
    </>
  )
}

/* ---------------- Add an agency (full screen) ---------------- */
export function NewAgency() {
  const s = useStore()
  const nav = useNavigate()
  const active = s.plans.filter(p => p.active)
  const [f, setF] = useState({ name: '', legalName: '', address: '', phone: '', email: '', timezone: 'Central Time', start: 'trial' as 'trial' | 'paid', planId: 'standard', adminName: '', adminEmail: '', adminPhone: '' })
  const [tried, setTried] = useState(false)
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const dup = s.agencies.find(a => a.name.trim().toLowerCase() === f.name.trim().toLowerCase())
  const emailTaken = s.users.find(u => u.email.toLowerCase() === f.adminEmail.trim().toLowerCase())
  const errs = {
    name: !f.name.trim() ? 'Enter the agency’s name.' : dup ? `${dup.name} is already on CORLIVA.` : '',
    address: !f.address.trim() ? 'Enter the main office address.' : '',
    email: !emailOk(f.email) ? 'Enter a working email for the agency.' : '',
    adminName: !f.adminName.trim() ? 'Who will set the agency up?' : '',
    adminEmail: !emailOk(f.adminEmail) ? 'Enter their email — the invite goes there.' : emailTaken ? `${f.adminEmail.trim()} already has a CORLIVA account.` : '',
  }
  const plan = s.plan(f.planId)!
  const save = () => {
    setTried(true); if (Object.values(errs).some(Boolean)) return
    const id = 'a' + (Math.max(...s.agencies.map(a => Number(a.id.slice(1)))) + 1)
    const trial = f.start === 'trial'
    const a: Agency = { id, name: f.name.trim(), legalName: f.legalName.trim() || f.name.trim(), address: f.address.trim(), phone: f.phone.trim(), email: f.email.trim(), timezone: f.timezone,
      status: trial ? 'Trial' : 'Active', planId: f.planId, since: TODAY, renews: addDays(30), trialEnds: trial ? addDays(30) : undefined, branches: [], counts: { users: 1, caregivers: 0, clients: 0, family: 0 },
      setup: { details: false, branches: false, services: false, team: false }, admin: { name: f.adminName.trim(), email: f.adminEmail.trim(), phone: f.adminPhone.trim(), status: 'Invited' },
      features: plan.features.includes('familyApp') ? ['familyApp'] : [], support: [], lastActive: 'Not signed in yet',
      history: [{ by: s.me.name, at: stampNow(), text: `Agency added ${trial ? `on a 30-day trial of ${plan.name}` : `on the ${plan.name} plan`}. Invite sent to ${f.adminName.trim()}.` }] }
    const u: PlatformUser = { id: 'u' + Date.now(), agencyId: id, name: f.adminName.trim(), email: f.adminEmail.trim(), role: 'Agency Admin', branch: 'All branches', status: 'Invited', lastActive: 'Invite sent', twoStep: false, history: [{ by: s.me.name, at: stampNow(), text: 'Invited as the first Agency Admin.' }] }
    s.setAgencies(x => [...x, a]); s.setUsers(x => [...x, u])
    if (!trial) {
      const n = Math.max(...s.subInvoices.map(i => Number(i.id.slice(4)))) + 1
      const inv: SubInvoice = { id: 'SUB-' + n, agencyId: id, planId: f.planId, from: TODAY, to: addDays(29), amount: plan.price, sent: TODAY, due: addDays(14) }
      s.setSubInvoices(x => [...x, inv])
    }
    s.log({ type: 'Agency', action: 'Added agency', record: a.name, agencyId: id, after: trial ? `Trial · ${plan.name}` : plan.name })
    s.toast(`${a.name} added. Invite emailed to ${u.name}.`); nav(`/agencies/${id}?from=/agencies`)
  }
  return (
    <>
      <DetailHead back={{ from: '/agencies', label: 'Agencies' }} title="Add an agency" crumb="Add an agency" sub="Creates the agency and emails an invite to its first Agency Admin, who then sets it up." />
      <div className="grid g-main-side" style={{ alignItems: 'start' }}>
        <div className="col" style={{ gap: 16 }}>
          <div className="card"><CardHead title="About the agency" /><div className="card-body grid g-2">
            <Field label="Agency name" required error={tried ? errs.name || undefined : undefined}><Input value={f.name} onChange={set('name')} placeholder="For example Lakeside Home Care" error={tried && !!errs.name} /></Field>
            <Field label="Legal name" helper="Shown on invoices. Leave empty if the same."><Input value={f.legalName} onChange={set('legalName')} /></Field>
            <Field label="Main office address" required error={tried ? errs.address || undefined : undefined}><Input value={f.address} onChange={set('address')} /></Field>
            <Field label="Phone"><Input value={f.phone} onChange={set('phone')} /></Field>
            <Field label="Agency email" required helper="For subscription invoices." error={tried ? errs.email || undefined : undefined}><Input value={f.email} onChange={set('email')} /></Field>
            <Field label="Time zone"><Select value={f.timezone} onChange={set('timezone')} options={TIMEZONES} /></Field>
          </div></div>
          <div className="card"><CardHead title="How they start" /><div className="card-body col" style={{ gap: 14 }}>
            <div className="seg" role="radiogroup">{(['trial', 'paid'] as const).map(k => <button key={k} className={f.start === k ? 'on' : ''} onClick={() => setF({ ...f, start: k })}>{k === 'trial' ? '30-day free trial' : 'Paid plan from today'}</button>)}</div>
            <Field label={f.start === 'trial' ? 'Plan to try' : 'Plan'} helper={`${money(plan.price)} a month · ${plan.branches ?? 'Any number of'} branch${plan.branches === 1 ? '' : 'es'} · up to ${plan.clients} clients`}>
              <Select value={f.planId} onChange={set('planId')} options={active.map(p => ({ value: p.id, label: `${p.name} — ${money(p.price)} a month` }))} />
            </Field>
            <div className="t-small t-muted">{f.start === 'trial' ? `No invoice now. The trial ends on ${longDate(addDays(30))}; you can start the paid plan any time before.` : `The first invoice (${money(plan.price)}) is sent today, due in 14 days.`}</div>
          </div></div>
          <div className="card"><CardHead title="First Agency Admin" sub="They get an email invite and finish setting up the agency in their own portal." /><div className="card-body grid g-2">
            <Field label="Full name" required error={tried ? errs.adminName || undefined : undefined}><Input value={f.adminName} onChange={set('adminName')} error={tried && !!errs.adminName} /></Field>
            <Field label="Email" required error={tried ? errs.adminEmail || undefined : undefined}><Input value={f.adminEmail} onChange={set('adminEmail')} error={tried && !!errs.adminEmail} /></Field>
            <Field label="Phone" helper="For the security code when they sign in."><Input value={f.adminPhone} onChange={set('adminPhone')} /></Field>
          </div></div>
          <div className="row" style={{ justifyContent: 'flex-end' }}><Button variant="secondary" onClick={() => nav('/agencies')}>Cancel</Button><Button icon={Send} onClick={save}>Add agency and send invite</Button></div>
        </div>
        <div className="card"><CardHead title="What happens next" /><div className="card-body col t-small" style={{ gap: 10 }}>
          {['The Agency Admin gets an email invite (it works once).', 'They choose a password and confirm their phone with a security code.', 'They finish the 4 set-up steps: agency details, branches, services, and inviting their team.', 'You can follow their set-up on the agency’s screen and send a reminder.', 'Nothing is ever deleted — an agency can be paused or closed, and its records are kept.'].map((t, k) => (
            <div key={k} className="row" style={{ alignItems: 'flex-start', gap: 10 }}><span className="t-caption" style={{ width: 22, height: 22, flexShrink: 0, borderRadius: 11, display: 'grid', placeItems: 'center', background: 'var(--status-info-soft)', color: 'var(--status-info)', fontWeight: 600 }}>{k + 1}</span><span>{t}</span></div>))}
        </div></div>
      </div>
    </>
  )
}

/* ---------------- Agency screen ---------------- */
type Tab = 'overview' | 'people' | 'subscription' | 'features' | 'support' | 'history'
export function AgencyDetail() {
  const s = useStore()
  const nav = useNavigate()
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const back = useFrom('/agencies', 'Agencies')
  const a = s.agency(id ?? '')
  const tab = (params.get('tab') ?? 'overview') as Tab
  const [dialog, setDialog] = useState<null | 'pause' | 'restart' | 'close' | 'edit' | 'startPaid' | 'extend' | 'plan' | 'invite' | 'support' | 'remind'>(null)
  const [featureOff, setFeatureOff] = useState<Feature | null>(null)
  const [aiOn, setAiOn] = useState<Feature | null>(null)
  const people = useMemo(() => s.users.filter(u => u.agencyId === id), [s.users, id])
  if (!a) return <div className="card"><EmptyState icon={Building2} tone="info" title="We can’t find that agency" text="It may have a different link." action={<Link className="btn btn-primary" to="/agencies">Back to Agencies</Link>} /></div>
  const plan = s.plan(a.planId)
  const closed = a.status === 'Closed'
  const invoices = s.subInvoices.filter(i => i.agencyId === a.id).sort((x, y) => y.from.localeCompare(x.from))
  const openSupport = a.support.find(supportOpen)
  const setTab = (t: Tab) => { const p = new URLSearchParams(params); if (t === 'overview') p.delete('tab'); else p.set('tab', t); setParams(p, { replace: true }) }
  const self = `/agencies/${a.id}${tab !== 'overview' ? `?tab=${tab}` : ''}`

  const actions = closed ? null : <>
    {a.status === 'Trial' && <><Button icon={Layers} onClick={() => setDialog('startPaid')}>Start paid plan</Button><Button variant="secondary" icon={CalendarPlus} onClick={() => setDialog('extend')}>Extend trial</Button></>}
    {a.status === 'Paused' ? <Button icon={PlayCircle} onClick={() => setDialog('restart')}>Restart agency</Button> : <Button variant="secondary" icon={PauseCircle} onClick={() => setDialog('pause')}>Pause agency</Button>}
    <Button variant="danger" icon={XCircle} onClick={() => setDialog('close')}>Close agency</Button>
  </>

  return (
    <>
      <DetailHead back={back} crumb={a.name} title={a.name} chips={<Chip tone={statusTone[a.status]}>{a.status}</Chip>}
        sub={`${plan?.name} plan · on CORLIVA since ${longDate(a.since)} · ${a.branches.length ? a.branches.join(', ') : 'no branches yet'}`} actions={actions}
        lead={<span className="avatar lg">{a.name.split(/\s+/).slice(0, 2).map(w => w[0]).join('')}</span>} />
      {closed && <AlertBanner tone="info" title="This agency is closed">{a.statusReason}. Nobody can sign in. Every record is kept read-only for the agreed time.</AlertBanner>}
      {a.status === 'Paused' && <AlertBanner tone="warning" title="Paused — nobody at this agency can sign in">{a.statusReason}. Visits, records and history are all kept. Restart the agency to let people back in.</AlertBanner>}
      {a.status === 'Payment late' && <AlertBanner tone="danger" title="Subscription payment is late" action={<Button size="sm" variant="secondary" onClick={() => setTab('subscription')}>See invoices</Button>}>{a.statusReason}. The agency can still work.</AlertBanner>}
      {openSupport && <AlertBanner tone="info" title={`Support access is open until ${openSupport.ends.split(', ')[1]}`} action={<Button size="sm" variant="secondary" onClick={() => setTab('support')}>Open</Button>}>{openSupport.reason}. View only — {openSupport.told} was told.</AlertBanner>}
      <div className="card">
        <div style={{ padding: '0 16px' }}><Tabs value={tab} onChange={setTab} tabs={[{ id: 'overview', label: 'Overview' }, { id: 'people', label: 'People', count: people.length }, { id: 'subscription', label: 'Subscription' }, { id: 'features', label: 'Features' }, { id: 'support', label: 'Support access' }, { id: 'history', label: 'History' }]} /></div>
      </div>

      {tab === 'overview' && <div className="grid g-main-side" style={{ alignItems: 'start' }}>
        <div className="col" style={{ gap: 16 }}>
          <div className="card"><CardHead title="Agency details" action={!closed && <Button size="sm" variant="secondary" icon={Pencil} onClick={() => setDialog('edit')}>Edit</Button>} />
            <div className="card-body"><dl className="kv">
              <dt>Name</dt><dd>{a.name}</dd><dt>Legal name</dt><dd>{a.legalName}</dd><dt>Address</dt><dd>{a.address}</dd><dt>Phone</dt><dd>{a.phone || '—'}</dd><dt>Email</dt><dd>{a.email}</dd><dt>Time zone</dt><dd>{a.timezone}</dd>
            </dl></div></div>
          <div className="card"><CardHead title="Set-up" sub="The Agency Admin does these in their own portal." action={setupDone(a) < 4 && !closed && <Button size="sm" variant="secondary" icon={Mail} onClick={() => setDialog('remind')}>Send a reminder</Button>} />
            <div className="card-body col" style={{ gap: 8 }}>{setupSteps.map(st => (
              <div key={st.id} className="row" style={{ gap: 10 }}>{a.setup[st.id] ? <CheckCircle2 size={18} color="var(--status-success)" /> : <Circle size={18} color="var(--text-muted)" />}<span className="grow t-small">{st.label}</span><Chip tone={a.setup[st.id] ? 'success' : 'neutral'}>{a.setup[st.id] ? 'Done' : 'Not yet'}</Chip></div>))}
            </div></div>
          <div className="card"><CardHead title="Agency Admin" action={<Link className="link-btn" to={`/users/${people.find(u => u.email === a.admin.email)?.id ?? ''}?from=${encodeURIComponent(self)}`}>Open</Link>} />
            <div className="card-body row wrap" style={{ gap: 12 }}>
              <span className="avatar">{a.admin.name.split(' ').map(w => w[0]).join('')}</span>
              <div className="grow"><div className="t-medium">{a.admin.name}</div><div className="t-caption t-muted">{a.admin.email} · {a.admin.phone || 'no phone'}</div></div>
              <Chip tone={a.admin.status === 'Active' ? 'success' : 'warning'}>{a.admin.status === 'Active' ? 'Signed up' : 'Invite sent'}</Chip>
              {a.admin.status === 'Invited' && !closed && <Button size="sm" variant="secondary" icon={Send} onClick={() => { s.changeAgency(a.id, () => ({}), `Invite sent again to ${a.admin.name}.`, { type: 'User', action: 'Resent Agency Admin invite', after: a.admin.email }); s.toast(`Invite sent again to ${a.admin.email}.`) }}>Resend invite</Button>}
            </div></div>
        </div>
        <div className="col" style={{ gap: 16 }}>
          <div className="card"><CardHead title="Size" /><div className="card-body"><dl className="kv">
            <dt>Office staff users</dt><dd>{a.counts.users}</dd><dt>Caregivers</dt><dd>{a.counts.caregivers}</dd><dt>Clients</dt><dd>{a.counts.clients}</dd><dt>Family members</dt><dd>{a.counts.family}</dd><dt>Branches</dt><dd>{a.branches.length ? a.branches.join(', ') : '—'}</dd><dt>Last used</dt><dd>{a.lastActive}</dd>
          </dl><div className="t-caption t-muted" style={{ marginTop: 10 }}>Counts only — client and care records stay with the agency.</div></div></div>
          <div className="card"><CardHead title="Subscription" action={<button className="link-btn" onClick={() => setTab('subscription')}>Open</button>} /><div className="card-body t-small col" style={{ gap: 6 }}>
            <span><b>{plan?.name}</b> · {money(plan?.price ?? 0)} a month</span>
            <span className="t-muted">{a.status === 'Trial' ? `Trial ends ${longDate(a.trialEnds ?? '')}` : closed ? 'No longer billed' : `Renews ${longDate(a.renews)}`}</span>
            {overLimit(a, plan).length > 0 && <Chip tone="warning">Over the plan’s limit</Chip>}
          </div></div>
        </div>
      </div>}

      {tab === 'people' && <div className="card">
        <CardHead title="People at this agency" sub="Other staff are invited by the agency’s own Agency Admin. You can help with sign-in problems." action={!closed && <Button size="sm" icon={UserPlus} onClick={() => setDialog('invite')}>Invite an Agency Admin</Button>} />
        {people.length === 0 ? <EmptyState icon={Building2} tone="info" title="Nobody yet" text="The Agency Admin invites the team during set-up." /> : <div className="table-wrap"><table className="tbl">
          <thead><tr><th>Name</th><th>Role</th><th>Branch</th><th>Status</th><th>Security code</th><th>Last used</th><th /></tr></thead>
          <tbody>{people.map(u => (
            <tr key={u.id} className="clickable" onClick={() => nav(`/users/${u.id}?from=${encodeURIComponent(self)}`)}>
              <td><div className="t-medium">{u.name}</div><div className="t-caption t-muted">{u.email}</div></td><td>{u.role}</td><td className="t-small">{u.branch}</td>
              <td><Chip tone={u.status === 'Active' ? 'success' : u.status === 'Invited' ? 'warning' : 'neutral'}>{u.status === 'Invited' ? 'Invite sent' : u.status}</Chip></td>
              <td className="t-small">{u.twoStep ? 'Set up' : <span className="t-muted">Not set up</span>}</td><td className="t-small t-muted">{u.lastActive}</td><td><ChevronRight size={14} /></td>
            </tr>))}</tbody></table></div>}
        <div className="t-caption t-muted" style={{ padding: '10px 16px' }}>Caregivers and family members sign in to their own apps and are counted on the Overview — {a.counts.caregivers} caregivers, {a.counts.family} family members.</div>
      </div>}

      {tab === 'subscription' && <div className="grid g-main-side" style={{ alignItems: 'start' }}>
        <div className="col" style={{ gap: 16 }}>
          <div className="card"><CardHead title="Plan" action={!closed && a.status !== 'Trial' && <Button size="sm" variant="secondary" icon={Layers} onClick={() => setDialog('plan')}>Change plan</Button>} />
            <div className="card-body col" style={{ gap: 12 }}>
              <div className="row wrap" style={{ gap: 10 }}><span className="t-h3">{plan?.name}</span><span className="t-muted">{money(plan?.price ?? 0)} a month</span>{plan && !plan.active && <Chip tone="neutral">No longer offered to new agencies</Chip>}</div>
              <div className="t-small">{a.status === 'Trial' ? `Free trial until ${longDate(a.trialEnds ?? '')}.` : closed ? 'Closed — no more invoices.' : `Renews every month. Next renewal ${longDate(a.renews)}.`}</div>
              {a.nextPlan && <AlertBanner tone="info" title={`Changes to ${s.plan(a.nextPlan.planId)?.name} on ${longDate(a.nextPlan.from)}`} action={<Button size="sm" variant="secondary" onClick={() => { s.changeAgency(a.id, () => ({ nextPlan: undefined }), `Planned change to ${s.plan(a.nextPlan!.planId)?.name} cancelled.`, { type: 'Subscription', action: 'Cancelled planned plan change' }); s.toast('Planned change cancelled.') }}>Cancel change</Button>}>Until then they stay on {plan?.name}.</AlertBanner>}
              <div className="col" style={{ gap: 10 }}>{usage(a, plan).map(u => { const pct = u.limit ? Math.min(100, (u.used / u.limit) * 100) : 20; const over = u.limit !== null && u.used > u.limit; return (
                <div key={u.label}><div className="row between t-small"><span>{u.label}</span><span className="t-medium">{u.used} of {u.limit ?? 'no limit'}</span></div>
                  <div className="bar" style={{ marginTop: 4 }}><span style={{ width: `${pct}%`, background: over ? 'var(--status-danger)' : pct > 85 ? 'var(--status-warning)' : 'var(--status-success)' }} /></div>
                  {over && <span className="t-caption" style={{ color: 'var(--status-danger)' }}>Over the limit — they can’t add more until they change plan.</span>}</div>) })}</div>
            </div></div>
        </div>
        <div className="card"><CardHead title="Subscription invoices" action={<Link className="link-btn" to="/subscriptions">All</Link>} />
          <div className="card-body">{invoices.length === 0 ? <div className="t-small t-muted">No invoices yet{a.status === 'Trial' ? ' — trials are free.' : '.'}</div> : invoices.map(i => (
            <Link key={i.id} to={`/subscriptions/${i.id}?from=${encodeURIComponent(self)}`} className="list-row clickable-row" style={{ color: 'inherit' }}>
              <div className="grow"><div className="t-small t-medium">{i.id} · {money(i.amount)}</div><div className="t-caption t-muted">{fmtDate(i.from, { day: 'numeric', month: 'short' })} – {fmtDate(i.to, { day: 'numeric', month: 'short' })} · due {fmtDate(i.due, { day: 'numeric', month: 'short' })}</div></div>
              <Chip tone={invTone[invState(i)]}>{invState(i)}</Chip></Link>))}</div></div>
      </div>}

      {tab === 'features' && <div className="card">
        <CardHead title="Features" sub="What this agency can use. A feature must be in their plan, and its connection must be working." />
        <div className="card-body">{FEATURES.map(ft => { const on = a.features.includes(ft.id); const block = featureBlock(a, plan, ft.id, s.integrations); return (
          <div key={ft.id} className="list-row">
            <div className="grow"><div className="t-medium">{ft.name}</div><div className="t-caption t-muted">{ft.about}</div>{block && <div className="t-caption row" style={{ gap: 4, marginTop: 2, color: on ? 'var(--status-danger)' : 'var(--text-muted)' }}><Lock size={12} />{block}{on ? ' It stays on until you switch it off.' : ''}</div>}</div>
            <Chip tone={on ? 'success' : 'neutral'}>{on ? 'On' : 'Off'}</Chip>
            <Toggle label={ft.name} on={on} disabled={closed || (!on && !!block)} onChange={v => {
              if (!v) { setFeatureOff(ft.id); return }
              if (ft.id.startsWith('ai')) { setAiOn(ft.id); return }
              s.changeAgency(a.id, x => ({ features: [...x.features, ft.id] }), `${ft.name} switched on.`, { type: 'Features', action: `Switched on ${ft.name}` }); s.toast(`${ft.name} switched on for ${a.name}.`)
            }} />
          </div>) })}</div>
      </div>}

      {tab === 'support' && <div className="grid g-main-side" style={{ alignItems: 'start' }}>
        <div className="card"><CardHead title="Support access" sub="Lets you look at this agency’s portal to help them. View only, for a set time." action={!openSupport && <Button size="sm" icon={Eye} disabled={closed} onClick={() => setDialog('support')}>Open support access</Button>} />
          <div className="card-body">{openSupport && <div className="list-row" style={{ borderColor: 'var(--border-focus)' }}>
            <Eye size={18} color="var(--action-primary)" /><div className="grow"><div className="t-medium">Open now · until {openSupport.ends.split(', ')[1]}</div><div className="t-caption t-muted">{openSupport.reason} · opened by {openSupport.by} · {openSupport.told} was told</div></div>
            <Button size="sm" variant="secondary" onClick={() => { s.changeAgency(a.id, x => ({ support: x.support.map(y => y.id === openSupport.id ? { ...y, endedEarly: stampNow() } : y) }), 'Support access ended early.', { type: 'Support access', action: 'Ended support access early' }); s.toast('Support access ended.') }}>End now</Button></div>}
            {a.support.filter(x => x !== openSupport).length === 0 && !openSupport ? <div className="t-small t-muted">Support access has never been opened for this agency.</div> : a.support.filter(x => x !== openSupport).slice().reverse().map(x => (
              <div key={x.id} className="list-row"><div className="grow"><div className="t-small t-medium">{x.started} – {x.endedEarly ? `${x.endedEarly.split(', ')[1]} (ended early)` : x.ends.split(', ')[1]}</div><div className="t-caption t-muted">{x.reason} · {x.by} · {x.told} was told</div></div><Chip tone="neutral">Ended</Chip></div>))}
          </div></div>
        <div className="card"><CardHead title="The rules" /><div className="card-body col t-small" style={{ gap: 8 }}>
          <span>• You need a reason, and it ends on its own after the time you choose.</span>
          <span>• You can look, but you can’t change anything in the agency’s records.</span>
          <span>• The Agency Admin is told straight away, and can see it in their Audit history.</span>
          <span>• Every look is kept in Audit history.</span>
          <span>• Not possible while the agency is closed.</span>
        </div></div>
      </div>}

      {tab === 'history' && <div className="card"><CardHead title="History" sub="Every change to this agency. Nothing is removed." action={<Link className="link-btn" to={`/audit?agency=${a.id}`}>See in Audit history</Link>} /><div className="card-body"><HistoryList items={a.history} /></div></div>}

      {dialog === 'pause' && <ReasonDialog title={`Pause ${a.name}?`} text="Nobody at the agency can sign in while it’s paused — office staff, caregivers or families. Every record is kept." confirm="Pause agency" danger placeholder="For example: agency asked to pause while they move offices" onClose={() => setDialog(null)}
        onConfirm={r => { s.changeAgency(a.id, () => ({ status: 'Paused', statusReason: r }), `Paused: ${r}. Nobody can sign in; all records kept.`, { type: 'Agency', action: 'Paused agency', before: a.status, after: 'Paused', reason: r }); s.toast(`${a.name} paused.`); setDialog(null) }} />}
      {dialog === 'restart' && <ReasonDialog title={`Restart ${a.name}?`} text="Everyone at the agency can sign in again." confirm="Restart agency" placeholder="For example: move finished, agency asked to restart" onClose={() => setDialog(null)}
        onConfirm={r => { const late = s.subInvoices.some(i => i.agencyId === a.id && invState(i) === 'Late'); const st: AgencyStatus = late ? 'Payment late' : a.trialEnds && a.trialEnds >= TODAY && !s.subInvoices.some(i => i.agencyId === a.id) ? 'Trial' : 'Active'
          s.changeAgency(a.id, () => ({ status: st, statusReason: late ? 'A subscription invoice is late' : undefined }), `Restarted: ${r}.`, { type: 'Agency', action: 'Restarted agency', before: 'Paused', after: st, reason: r }); s.toast(`${a.name} restarted.`); setDialog(null) }} />}
      {dialog === 'close' && <CloseDialog a={a} onClose={() => setDialog(null)} />}
      {dialog === 'edit' && <EditDetails a={a} onClose={() => setDialog(null)} />}
      {dialog === 'startPaid' && <StartPaid a={a} onClose={() => setDialog(null)} />}
      {dialog === 'extend' && <ExtendTrial a={a} onClose={() => setDialog(null)} />}
      {dialog === 'plan' && <ChangePlan a={a} onClose={() => setDialog(null)} />}
      {dialog === 'invite' && <InviteAdmin a={a} onClose={() => setDialog(null)} />}
      {dialog === 'support' && <OpenSupport a={a} onClose={() => setDialog(null)} />}
      {dialog === 'remind' && <Modal title="Send a set-up reminder?" sub={`An email goes to ${a.admin.name} (${a.admin.email}) listing the steps still to do.`} onClose={() => setDialog(null)} footer={<><Button variant="secondary" onClick={() => setDialog(null)}>Cancel</Button><Button icon={Mail} onClick={() => { s.changeAgency(a.id, () => ({}), `Set-up reminder sent to ${a.admin.name}.`, { type: 'Agency', action: 'Sent set-up reminder' }); s.toast('Reminder sent.'); setDialog(null) }}>Send reminder</Button></>}>
        <div className="col t-small" style={{ gap: 6 }}>{setupSteps.filter(st => !a.setup[st.id]).map(st => <span key={st.id}>• {st.label}</span>)}</div></Modal>}
      {featureOff && <ReasonDialog title={`Switch off ${FEATURES.find(f => f.id === featureOff)?.name}?`} text={`${a.name} stops using it straight away. Anything already sent or saved is kept.`} confirm="Switch off" danger onClose={() => setFeatureOff(null)}
        onConfirm={r => { const ft = FEATURES.find(f => f.id === featureOff)!; s.changeAgency(a.id, x => ({ features: x.features.filter(f => f !== featureOff) }), `${ft.name} switched off: ${r}`, { type: 'Features', action: `Switched off ${ft.name}`, reason: r }); s.toast(`${ft.name} switched off.`); setFeatureOff(null) }} />}
      {aiOn && <Modal title={`Switch on ${FEATURES.find(f => f.id === aiOn)?.name}?`} onClose={() => setAiOn(null)} footer={<><Button variant="secondary" onClick={() => setAiOn(null)}>Cancel</Button><Button onClick={() => { const ft = FEATURES.find(f => f.id === aiOn)!; s.changeAgency(a.id, x => ({ features: [...x.features, aiOn] }), `${ft.name} switched on.`, { type: 'Features', action: `Switched on ${ft.name}` }); s.toast(`${ft.name} switched on.`); setAiOn(null) }}>Switch on</Button></>}>
        <div className="col t-small" style={{ gap: 8 }}>{s.integrations.find(i => i.id === 'ai')!.settings.map(x => <span key={x.label}><b>{x.label}:</b> {x.value}</span>)}<span className="t-muted">The Agency Admin should agree to this first.</span></div></Modal>}
    </>
  )
}

function CloseDialog({ a, onClose }: { a: Agency; onClose: () => void }) {
  const s = useStore()
  const [reason, setReason] = useState('')
  const [typed, setTyped] = useState('')
  const [tried, setTried] = useState(false)
  const owed = s.subInvoices.filter(i => i.agencyId === a.id && !i.paid && !i.cancelled)
  const ok = reason.trim().length >= 5 && typed.trim().toLowerCase() === a.name.toLowerCase()
  return (
    <Modal title={`Close ${a.name}?`} sub="Use this when an agency stops using CORLIVA. It can’t be undone here." onClose={onClose} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant="danger-solid" icon={XCircle} onClick={() => {
      setTried(true); if (!ok) return
      s.changeAgency(a.id, () => ({ status: 'Closed', statusReason: reason.trim(), nextPlan: undefined, support: a.support.map(x => supportOpen(x) ? { ...x, endedEarly: stampNow() } : x) }), `Closed: ${reason.trim()}. Records kept read-only.`, { type: 'Agency', action: 'Closed agency', before: a.status, after: 'Closed', reason: reason.trim() })
      s.toast(`${a.name} closed. Records kept.`); onClose()
    }}>Close agency</Button></>}>
      <AlertBanner tone="warning" title="What happens">Nobody at the agency can sign in. Nothing is deleted — records are kept read-only for the time in “Keeping records”. No more invoices are sent.</AlertBanner>
      {owed.length > 0 && <AlertBanner tone="danger" title={`${plural(owed.length, 'invoice')} not paid`}>{owed.map(i => `${i.id} (${money(i.amount)})`).join(', ')} stay open so the money can still be collected.</AlertBanner>}
      <Field label="Reason" required error={tried && reason.trim().length < 5 ? 'Please write a short reason.' : undefined}><Textarea value={reason} onChange={e => setReason(e.target.value)} placeholder="For example: agency stopped trading" /></Field>
      <Field label={`Type the agency’s name to confirm: ${a.name}`} required error={tried && typed.trim().toLowerCase() !== a.name.toLowerCase() ? 'The name doesn’t match.' : undefined}><Input value={typed} onChange={e => setTyped(e.target.value)} /></Field>
    </Modal>
  )
}

function EditDetails({ a, onClose }: { a: Agency; onClose: () => void }) {
  const s = useStore()
  const [f, setF] = useState({ name: a.name, legalName: a.legalName, address: a.address, phone: a.phone, email: a.email, timezone: a.timezone })
  const [reason, setReason] = useState('')
  const [tried, setTried] = useState(false)
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const changed = (Object.keys(f) as (keyof typeof f)[]).filter(k => f[k].trim() !== String(a[k]))
  const dup = s.agencies.find(x => x.id !== a.id && x.name.toLowerCase() === f.name.trim().toLowerCase())
  const err = !f.name.trim() ? 'Enter a name.' : dup ? 'Another agency already has that name.' : !emailOk(f.email) ? 'Enter a working email.' : !changed.length ? 'Nothing has changed.' : reason.trim().length < 5 ? 'Say why — the Agency Admin usually changes these themselves.' : ''
  return (
    <Modal wide title="Edit agency details" sub="The Agency Admin can also change these in their own portal." onClose={onClose} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={() => {
      setTried(true); if (err) return
      const patch = Object.fromEntries(changed.map(k => [k, f[k].trim()])) as Partial<Agency>
      s.changeAgency(a.id, () => patch, `Details changed (${changed.join(', ')}): ${reason.trim()}`, { type: 'Agency', action: 'Changed agency details', before: changed.map(k => `${k}: ${a[k]}`).join('; '), after: changed.map(k => `${k}: ${f[k].trim()}`).join('; '), reason: reason.trim() })
      s.toast('Details saved.'); onClose()
    }}>Save changes</Button></>}>
      {tried && err && <AlertBanner tone="danger" title="Not saved">{err}</AlertBanner>}
      <div className="grid g-2">
        <Field label="Agency name" required><Input value={f.name} onChange={set('name')} /></Field><Field label="Legal name"><Input value={f.legalName} onChange={set('legalName')} /></Field>
        <Field label="Address"><Input value={f.address} onChange={set('address')} /></Field><Field label="Phone"><Input value={f.phone} onChange={set('phone')} /></Field>
        <Field label="Email" required><Input value={f.email} onChange={set('email')} /></Field><Field label="Time zone"><Select value={f.timezone} onChange={set('timezone')} options={TIMEZONES} /></Field>
      </div>
      <Field label="Reason" required><Textarea value={reason} onChange={e => setReason(e.target.value)} placeholder="For example: Fred asked us to fix the address" /></Field>
    </Modal>
  )
}

function StartPaid({ a, onClose }: { a: Agency; onClose: () => void }) {
  const s = useStore()
  const [planId, setPlanId] = useState(a.planId)
  const p = s.plan(planId)!
  const over = overLimit(a, p)
  return (
    <Modal title="Start the paid plan" sub={`The trial ends today and the first invoice is sent, due in 14 days.`} onClose={onClose} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button icon={Layers} onClick={() => {
      const n = Math.max(...s.subInvoices.map(i => Number(i.id.slice(4)))) + 1
      s.setSubInvoices(x => [...x, { id: 'SUB-' + n, agencyId: a.id, planId, from: TODAY, to: addDays(29), amount: p.price, sent: TODAY, due: addDays(14) }])
      s.changeAgency(a.id, x => ({ status: 'Active', planId, trialEnds: undefined, renews: addDays(30), features: x.features.filter(f => p.features.includes(f)) }), `Paid ${p.name} plan started. Invoice SUB-${n} sent.`, { type: 'Subscription', action: 'Started paid plan', before: 'Trial', after: p.name })
      s.toast(`${a.name} is now on ${p.name}. Invoice SUB-${n} sent.`); onClose()
    }}>Start {p.name}</Button></>}>
      <Field label="Plan" helper={`${money(p.price)} a month`}><Select value={planId} onChange={e => setPlanId(e.target.value)} options={s.plans.filter(x => x.active).map(x => ({ value: x.id, label: `${x.name} — ${money(x.price)} a month` }))} /></Field>
      {over.length > 0 && <AlertBanner tone="warning" title="Over this plan’s limits">{over.map(u => `${u.label}: ${u.used} of ${u.limit}`).join(' · ')}</AlertBanner>}
    </Modal>
  )
}

function ExtendTrial({ a, onClose }: { a: Agency; onClose: () => void }) {
  const s = useStore()
  const max = addDays(daysBetween(TODAY, a.trialEnds ?? TODAY) + 30)
  const [date, setDate] = useState(addDays(daysBetween(TODAY, a.trialEnds ?? TODAY) + 14))
  const [reason, setReason] = useState('')
  const [tried, setTried] = useState(false)
  const err = !date || date <= (a.trialEnds ?? TODAY) ? 'Choose a day after the current end.' : date > max ? 'A trial can be made longer by up to 30 days at a time.' : ''
  return (
    <Modal title="Extend the trial" sub={`Now ends ${longDate(a.trialEnds ?? '')}.`} onClose={onClose} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={() => {
      setTried(true); if (err || reason.trim().length < 5) return
      s.changeAgency(a.id, () => ({ trialEnds: date, renews: date }), `Trial extended to ${longDate(date)}: ${reason.trim()}`, { type: 'Subscription', action: 'Extended trial', before: a.trialEnds, after: date, reason: reason.trim() }); s.toast(`Trial now ends ${longDate(date)}.`); onClose()
    }}>Extend trial</Button></>}>
      <Field label="New end date" required error={tried ? err || undefined : undefined}><Input type="date" min={a.trialEnds} max={max} value={date} onChange={e => setDate(e.target.value)} /></Field>
      <Field label="Reason" required error={tried && reason.trim().length < 5 ? 'Please write a short reason.' : undefined}><Textarea value={reason} onChange={e => setReason(e.target.value)} placeholder="For example: they need two more weeks to move their records" /></Field>
    </Modal>
  )
}

function ChangePlan({ a, onClose }: { a: Agency; onClose: () => void }) {
  const s = useStore()
  const options = s.plans.filter(p => p.active && p.id !== a.planId)
  const [planId, setPlanId] = useState(options[0]?.id ?? '')
  const [when, setWhen] = useState<'renewal' | 'now'>('renewal')
  const [reason, setReason] = useState('')
  const [tried, setTried] = useState(false)
  const p = s.plan(planId)
  const over = p ? overLimit(a, p) : []
  const lose = a.features.filter(f => !p?.features.includes(f))
  return (
    <Modal title="Change plan" sub={`Now on ${s.plan(a.planId)?.name} (${money(s.plan(a.planId)?.price ?? 0)} a month).`} onClose={onClose} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button disabled={!p} onClick={() => {
      setTried(true); if (!p || reason.trim().length < 5) return
      if (when === 'now') s.changeAgency(a.id, x => ({ planId, nextPlan: undefined, features: x.features.filter(f => p.features.includes(f)) }), `Plan changed to ${p.name} straight away: ${reason.trim()}${lose.length ? `. Switched off: ${lose.map(f => FEATURES.find(x => x.id === f)?.name).join(', ')}` : ''}.`, { type: 'Subscription', action: 'Changed plan', before: s.plan(a.planId)?.name, after: p.name, reason: reason.trim() })
      else s.changeAgency(a.id, () => ({ nextPlan: { planId, from: a.renews } }), `Plan will change to ${p.name} on ${longDate(a.renews)}: ${reason.trim()}`, { type: 'Subscription', action: 'Planned plan change', before: s.plan(a.planId)?.name, after: `${p.name} from ${a.renews}`, reason: reason.trim() })
      s.toast(when === 'now' ? `Now on ${p.name}. The next invoice uses the new price.` : `Changes to ${p.name} on ${longDate(a.renews)}.`); onClose()
    }}>Change plan</Button></>}>
      <Field label="New plan"><Select value={planId} onChange={e => setPlanId(e.target.value)} options={options.map(x => ({ value: x.id, label: `${x.name} — ${money(x.price)} a month` }))} /></Field>
      <div className="seg">{(['renewal', 'now'] as const).map(k => <button key={k} className={when === k ? 'on' : ''} onClick={() => setWhen(k)}>{k === 'renewal' ? `From next renewal (${fmtDate(a.renews, { day: 'numeric', month: 'short' })})` : 'Straight away'}</button>)}</div>
      {over.length > 0 && <AlertBanner tone="warning" title="They’re over this plan’s limits">{over.map(u => `${u.label}: ${u.used} of ${u.limit}`).join(' · ')}. Nothing is removed, but they can’t add more.</AlertBanner>}
      {lose.length > 0 && <AlertBanner tone="warning" title="Features that will be switched off">{lose.map(f => FEATURES.find(x => x.id === f)?.name).join(', ')}</AlertBanner>}
      <Field label="Reason" required error={tried && reason.trim().length < 5 ? 'Please write a short reason.' : undefined}><Textarea value={reason} onChange={e => setReason(e.target.value)} placeholder="For example: opening a third branch" /></Field>
    </Modal>
  )
}

function InviteAdmin({ a, onClose }: { a: Agency; onClose: () => void }) {
  const s = useStore()
  const [f, setF] = useState({ name: '', email: '', phone: '', reason: '' })
  const [tried, setTried] = useState(false)
  const taken = s.users.find(u => u.email.toLowerCase() === f.email.trim().toLowerCase())
  const errs = { name: !f.name.trim() ? 'Enter their name.' : '', email: !emailOk(f.email) ? 'Enter their email.' : taken ? 'This email already has a CORLIVA account.' : '', reason: f.reason.trim().length < 5 ? 'Say why — normally the agency invites its own people.' : '' }
  return (
    <Modal title="Invite an Agency Admin" sub={`For when ${a.name} has lost access, or asks for a second Agency Admin. They get an email invite.`} onClose={onClose} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button icon={Send} onClick={() => {
      setTried(true); if (Object.values(errs).some(Boolean)) return
      const u: PlatformUser = { id: 'u' + Date.now(), agencyId: a.id, name: f.name.trim(), email: f.email.trim(), role: 'Agency Admin', branch: 'All branches', status: 'Invited', lastActive: 'Invite sent', twoStep: false, history: [{ by: s.me.name, at: stampNow(), text: `Invited as Agency Admin: ${f.reason.trim()}` }] }
      s.setUsers(x => [...x, u]); s.changeAgency(a.id, x => ({ counts: { ...x.counts, users: x.counts.users + 1 } }), `${u.name} invited as Agency Admin: ${f.reason.trim()}`, { type: 'User', action: 'Invited Agency Admin', after: `${u.name} (${u.email})`, reason: f.reason.trim() })
      s.toast(`Invite emailed to ${u.email}.`); onClose()
    }}>Send invite</Button></>}>
      <Field label="Full name" required error={tried ? errs.name || undefined : undefined}><Input value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></Field>
      <Field label="Email" required error={tried ? errs.email || undefined : undefined}><Input value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></Field>
      <Field label="Phone" helper="For their security code."><Input value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} /></Field>
      <Field label="Reason" required error={tried ? errs.reason || undefined : undefined}><Textarea value={f.reason} onChange={e => setF({ ...f, reason: e.target.value })} placeholder="For example: Fred asked for a second admin while he is away" /></Field>
    </Modal>
  )
}

function OpenSupport({ a, onClose }: { a: Agency; onClose: () => void }) {
  const s = useStore()
  const [mins, setMins] = useState('60')
  const [reason, setReason] = useState('')
  const [tried, setTried] = useState(false)
  return (
    <Modal title={`Open support access to ${a.name}`} sub={`View only. ${a.admin.name} is told straight away.`} onClose={onClose} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button icon={Eye} onClick={() => {
      setTried(true); if (reason.trim().length < 5) return
      const end = new Date(Date.now() + Number(mins) * 60000)
      const endStamp = `${end.getDate()} ${end.toLocaleDateString('en-US', { month: 'short' })}, ${String(end.getHours()).padStart(2, '0')}:${String(end.getMinutes()).padStart(2, '0')}`
      s.changeAgency(a.id, x => ({ support: [...x.support, { id: 'ss' + Date.now(), reason: reason.trim(), by: s.me.name, started: stampNow(), ends: endStamp, until: end.getTime(), told: a.admin.name }] }), `Support access opened until ${endStamp.split(', ')[1]}: ${reason.trim()}`, { type: 'Support access', action: `Opened support access (${Number(mins) < 60 ? mins + ' minutes' : Number(mins) / 60 + ' hour' + (mins === '60' ? '' : 's')})`, reason: reason.trim() })
      s.toast(`Support access open until ${endStamp.split(', ')[1]}. ${a.admin.name} was told.`); onClose()
    }}>Open support access</Button></>}>
      <Field label="Why do you need to look?" required error={tried && reason.trim().length < 5 ? 'Please write a short reason.' : undefined}><Textarea value={reason} onChange={e => setReason(e.target.value)} placeholder="For example: Fred can’t see South Branch visits on the schedule" /></Field>
      <Field label="For how long"><Select value={mins} onChange={e => setMins(e.target.value)} options={[{ value: '30', label: '30 minutes' }, { value: '60', label: '1 hour' }, { value: '240', label: '4 hours' }]} /></Field>
      <AlertBanner tone="info" title="View only">You can see what they see. You can’t change any of their records.</AlertBanner>
    </Modal>
  )
}
