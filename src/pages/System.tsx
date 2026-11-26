import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ShieldCheck, Server, ClipboardCheck, Save, RotateCcw, CheckCircle2, AlertTriangle, XCircle, Pencil } from 'lucide-react'
import { useStore, longDate, stampNow } from '../data/store'
import { Role, TODAY } from '../data/seed'
import { failureOpen, intTone, plural } from '../data/platform'
import { AlertBanner, Button, CardHead, Chip, Field, Input, Modal, PageHead, ReasonDialog, Select, Tabs, Textarea } from '../components/ui'

type Tab = 'security' | 'backups' | 'monitoring' | 'environments' | 'retention'
const ROLES: Role[] = ['Agency Admin', 'Care Coordinator', 'Care Supervisor', 'Director of Nursing', 'HR Officer', 'Finance Officer', 'Caregiver', 'Client / Family']

export default function System() {
  const s = useStore()
  const [params, setParams] = useSearchParams()
  const tab = (['security', 'backups', 'monitoring', 'environments', 'retention'].includes(params.get('tab') ?? '') ? params.get('tab') : 'monitoring') as Tab
  return (
    <>
      <PageHead title="System" crumb="System" sub="How the platform is running, sign-in security, backups, and how long records are kept." />
      <div className="card"><div style={{ padding: '0 16px' }}><Tabs value={tab} onChange={t => setParams(t === 'monitoring' ? {} : { tab: t })} tabs={[
        { id: 'monitoring', label: 'How it’s running', count: s.errors.filter(e => e.state === 'New').length },
        { id: 'security', label: 'Sign-in security' }, { id: 'backups', label: 'Backups' }, { id: 'environments', label: 'Live and test' },
        { id: 'retention', label: 'Keeping records' }]} /></div></div>
      {tab === 'monitoring' && <Monitoring />}
      {tab === 'security' && <Security />}
      {tab === 'backups' && <Backups />}
      {tab === 'environments' && <Environments />}
      {tab === 'retention' && <Retention />}
    </>
  )
}

function Monitoring() {
  const s = useStore()
  const fails = s.failures.filter(failureOpen)
  const lastGood = s.backups.find(b => b.state === 'Finished')
  const checks = [
    { name: 'Sign in and pages', ok: !s.errors.some(e => e.state === 'New' && e.area === 'Sign in'), text: s.errors.some(e => e.state === 'New' && e.area === 'Sign in') ? 'Security code texts were slow' : 'Working normally' },
    { name: 'Connections', ok: !s.integrations.some(i => i.status === 'Problem'), text: s.integrations.filter(i => i.status === 'Problem').map(i => i.name).join(', ') || 'All working', to: '/integrations' },
    { name: 'Messages delivered', ok: fails.length === 0, text: fails.length ? `${plural(fails.length, 'item')} not delivered` : 'Everything delivered', to: '/integrations?tab=problems' },
    { name: 'Backups', ok: !!lastGood && lastGood === s.backups[0], text: lastGood ? `Last good backup ${lastGood.when}` : 'No good backup', to: '/system?tab=backups' },
  ]
  return (
    <div className="grid g-main-side" style={{ alignItems: 'start' }}>
      <div className="card"><CardHead title="Errors" sub="Problems the platform noticed. Mark them once someone has looked." />
        <div className="card-body">{s.errors.length === 0 ? <div className="t-small t-muted">No errors.</div> : s.errors.map(e => (
          <div key={e.id} className="list-row">
            <AlertTriangle size={18} color={e.state === 'New' ? 'var(--status-warning)' : 'var(--text-muted)'} />
            <div className="grow"><div className="t-medium">{e.area} · {e.message}</div><div className="t-caption t-muted">{e.when}{e.agencyId ? ` · ${s.agency(e.agencyId)?.name}` : ' · all agencies'} · happened {plural(e.count, 'time')}</div></div>
            <Chip tone={e.state === 'New' ? 'warning' : 'neutral'}>{e.state}</Chip>
            {e.state === 'New' && <Button size="sm" variant="secondary" onClick={() => { s.setErrors(x => x.map(y => y.id === e.id ? { ...y, state: 'Looked at' } : y)); s.log({ type: 'System', action: `Marked error as looked at: ${e.area}`, record: e.message }); s.toast('Marked as looked at.') }}>Mark as looked at</Button>}
          </div>))}</div></div>
      <div className="card"><CardHead title="Right now" /><div className="card-body col" style={{ gap: 10 }}>{checks.map(c => (
        <div key={c.name} className="row" style={{ gap: 10, alignItems: 'flex-start' }}>{c.ok ? <CheckCircle2 size={18} color="var(--status-success)" /> : <AlertTriangle size={18} color="var(--status-warning)" />}
          <div className="grow"><div className="t-small t-medium">{c.name}</div><div className="t-caption t-muted">{c.text}</div></div>{c.to && !c.ok && <Link className="link-btn t-small" to={c.to}>Open</Link>}</div>))}
        <div className="divider" />{s.integrations.map(i => <div key={i.id} className="row between t-small"><span>{i.name}</span><Chip tone={intTone[i.status]}>{i.status}</Chip></div>)}
      </div></div>
    </div>
  )
}

function Security() {
  const s = useStore()
  const [f, setF] = useState(() => ({ ...s.security, twoStepFor: [...s.security.twoStepFor] }))
  const [saving, setSaving] = useState(false)
  const changes = [
    f.sessionMins !== s.security.sessionMins && `signed out after ${s.security.sessionMins} → ${f.sessionMins} minutes of no use`,
    f.rememberDays !== s.security.rememberDays && `ask for the code again after ${s.security.rememberDays} → ${f.rememberDays} days`,
    f.minPassword !== s.security.minPassword && `shortest password ${s.security.minPassword} → ${f.minPassword}`,
    f.lockAfter !== s.security.lockAfter && `lock after ${s.security.lockAfter} → ${f.lockAfter} wrong tries`,
    f.codeBy !== s.security.codeBy && `security code sent by ${f.codeBy.toLowerCase()}`,
    [...f.twoStepFor].sort().join() !== [...s.security.twoStepFor].sort().join() && `security code needed for: ${f.twoStepFor.join(', ') || 'nobody'}`,
  ].filter(Boolean) as string[]
  const err = f.minPassword < 8 ? 'Passwords must be at least 8 characters.' : f.sessionMins < 5 || f.sessionMins > 480 ? 'Choose between 5 and 480 minutes.' : f.lockAfter < 3 || f.lockAfter > 10 ? 'Choose between 3 and 10 tries.' : !f.twoStepFor.includes('Agency Admin') ? 'Agency Admins must always use a security code.' : ''
  const n = (v: string) => Number(v.replace(/\D/g, '')) || 0
  return (
    <div className="grid g-main-side" style={{ alignItems: 'start' }}>
      <div className="card"><CardHead title="Sign-in rules" sub="For every agency and every person." /><div className="card-body col" style={{ gap: 14 }}>
        {err && <AlertBanner tone="danger" title="Can’t save yet">{err}</AlertBanner>}
        <div className="grid g-2">
          <Field label="Sign out after no use (minutes)" helper="Keeps records safe on shared computers."><Input inputMode="numeric" value={String(f.sessionMins)} onChange={e => setF({ ...f, sessionMins: n(e.target.value) })} /></Field>
          <Field label="Ask for the security code again after (days)"><Input inputMode="numeric" value={String(f.rememberDays)} onChange={e => setF({ ...f, rememberDays: n(e.target.value) })} /></Field>
          <Field label="Shortest password (characters)" helper="At least 8, with a letter and a number."><Input inputMode="numeric" value={String(f.minPassword)} onChange={e => setF({ ...f, minPassword: n(e.target.value) })} /></Field>
          <Field label="Lock the account after this many wrong tries" helper="They unlock with a password reset."><Input inputMode="numeric" value={String(f.lockAfter)} onChange={e => setF({ ...f, lockAfter: n(e.target.value) })} /></Field>
          <Field label="Security code sent by"><Select value={f.codeBy} onChange={e => setF({ ...f, codeBy: e.target.value })} options={['Text message', 'Email']} /></Field>
        </div>
        <div><div className="t-small t-medium" style={{ marginBottom: 8 }}>Who must use a security code when signing in</div>
          <div className="grid g-2" style={{ gap: 8 }}>{ROLES.map(r => <label key={r} className="check"><input type="checkbox" checked={f.twoStepFor.includes(r)} disabled={r === 'Agency Admin'} onChange={() => setF({ ...f, twoStepFor: f.twoStepFor.includes(r) ? f.twoStepFor.filter(x => x !== r) : [...f.twoStepFor, r] })} />{r}</label>)}</div></div>
        <div className="row" style={{ justifyContent: 'flex-end' }}><Button variant="secondary" disabled={!changes.length} onClick={() => setF({ ...s.security, twoStepFor: [...s.security.twoStepFor] })}>Undo</Button><Button icon={Save} disabled={!changes.length || !!err} onClick={() => setSaving(true)}>Save rules</Button></div>
      </div></div>
      <div className="card"><CardHead title="Always on" /><div className="card-body col t-small" style={{ gap: 8 }}>
        <span>• Passwords are never shown to anyone, including you.</span><span>• A switched-off person is signed out everywhere straight away.</span>
        <span>• Every sign-in, role change and switch-off is kept in Audit history.</span><span>• Each agency only ever sees its own records.</span>
      </div></div>
      {saving && <ReasonDialog title="Save the new sign-in rules?" text={changes.join(' · ') + '. People get the new rules next time they sign in.'} confirm="Save rules" onClose={() => setSaving(false)}
        onConfirm={r => { s.log({ type: 'System', action: 'Changed sign-in rules', record: 'Sign-in security', before: '', after: changes.join('; '), reason: r }); s.setSecurity(f); setSaving(false); s.toast('Sign-in rules saved.') }} />}
    </div>
  )
}

function Backups() {
  const s = useStore()
  const [asking, setAsking] = useState(false)
  const [cancel, setCancel] = useState<string | null>(null)
  return (
    <div className="grid g-main-side" style={{ alignItems: 'start' }}>
      <div className="col" style={{ gap: 16 }}>
        {s.backups.slice(0, 7).some(b => b.state === 'Failed') && <AlertBanner tone="warning" title="A backup failed this week">{s.backups.find(b => b.state === 'Failed')!.when}. The backups after it finished, so nothing is missing.</AlertBanner>}
        <div className="card"><CardHead title="Backups" sub="Made every night at 2:00. Daily backups kept 35 days, weekly ones 90 days." action={<Button size="sm" icon={RotateCcw} onClick={() => setAsking(true)}>Ask to restore</Button>} />
          <div className="table-wrap"><table className="tbl"><thead><tr><th>When</th><th>Kind</th><th>Size</th><th>Kept until</th><th>Result</th></tr></thead>
            <tbody>{s.backups.map(b => <tr key={b.id}><td>{b.when}</td><td>{b.kind}</td><td className="t-small">{b.size}</td><td className="t-small">{longDate(b.keptUntil)}</td><td><Chip tone={b.state === 'Finished' ? 'success' : 'danger'}>{b.state}</Chip></td></tr>)}</tbody></table></div></div>
      </div>
      <div className="col" style={{ gap: 16 }}>
        <div className="card"><CardHead title="Restore requests" /><div className="card-body">{s.restores.length === 0 ? <div className="t-small t-muted">None. A restore puts records back as they were at a backup.</div> : s.restores.slice().reverse().map(r => (
          <div key={r.id} className="list-row"><div className="grow"><div className="t-small t-medium">{r.agencyId === 'all' ? 'Whole platform' : s.agency(r.agencyId)?.name} · back to {r.point}</div><div className="t-caption t-muted">{r.reason} · {r.by} · {r.at}</div></div>
            <Chip tone={r.state === 'Done' ? 'success' : r.state === 'Cancelled' ? 'neutral' : 'warning'}>{r.state}</Chip>
            {r.state === 'Waiting for second check' && <Button size="sm" variant="ghost" icon={XCircle} onClick={() => setCancel(r.id)}>Cancel</Button>}</div>))}</div></div>
        <div className="card"><CardHead title="How a restore works" /><div className="card-body col t-small" style={{ gap: 6 }}>
          <span>1. You ask, with a reason.</span><span>2. A second Platform Admin checks and starts it — you can’t start your own.</span><span>3. The agency is told before and after.</span><span>4. Records made after that backup are kept aside, not lost.</span>
        </div></div>
      </div>
      {asking && <AskRestore onClose={() => setAsking(false)} />}
      {cancel && <ReasonDialog title="Cancel this restore request?" text="It won’t be done. The request stays in the list." confirm="Cancel request" onClose={() => setCancel(null)}
        onConfirm={r => { s.setRestores(x => x.map(y => y.id === cancel ? { ...y, state: 'Cancelled' } : y)); s.log({ type: 'System', action: 'Cancelled restore request', record: 'Backups', reason: r }); s.toast('Request cancelled.'); setCancel(null) }} />}
    </div>
  )
}

function AskRestore({ onClose }: { onClose: () => void }) {
  const s = useStore()
  const good = s.backups.filter(b => b.state === 'Finished')
  const [agencyId, setAgencyId] = useState(s.agencies[0].id)
  const [point, setPoint] = useState(good[0]?.when ?? '')
  const [reason, setReason] = useState('')
  const [tried, setTried] = useState(false)
  return (
    <Modal title="Ask to restore from a backup" sub="Only for serious problems, like records damaged by mistake. A second Platform Admin must check it." onClose={onClose} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button icon={RotateCcw} onClick={() => {
      setTried(true); if (reason.trim().length < 10) return
      s.setRestores(x => [...x, { id: 'rs' + Date.now(), agencyId, point, reason: reason.trim(), by: s.me.name, at: stampNow(), state: 'Waiting for second check' }])
      s.log({ type: 'System', action: 'Asked to restore from backup', record: 'Backups', agencyId: agencyId === 'all' ? undefined : agencyId, after: `${agencyId === 'all' ? 'Whole platform' : s.agency(agencyId)?.name} → ${point}`, reason: reason.trim() })
      s.toast('Request sent for a second check.'); onClose()
    }}>Send request</Button></>}>
      <Field label="What to restore"><Select value={agencyId} onChange={e => setAgencyId(e.target.value)} options={[...s.agencies.map(a => ({ value: a.id, label: a.name })), { value: 'all', label: 'Whole platform' }]} /></Field>
      <Field label="Back to the backup from"><Select value={point} onChange={e => setPoint(e.target.value)} options={good.map(b => b.when)} /></Field>
      <Field label="What happened" required error={tried && reason.trim().length < 10 ? 'Please explain what happened.' : undefined}><Textarea value={reason} onChange={e => setReason(e.target.value)} placeholder="For example: a bad import changed 40 client addresses last night" /></Field>
    </Modal>
  )
}

function Environments() {
  const s = useStore()
  return (
    <>
      <AlertBanner tone="info" title="Live and test are kept apart">Changes are tried in Test first. Real people’s records are never copied into Test.</AlertBanner>
      <div className="grid g-2">{s.environments.map(e => (
        <div key={e.name} className="card card-pad col" style={{ gap: 10 }}>
          <div className="row between"><span className="row t-h3" style={{ gap: 8 }}><Server size={18} />{e.name}</span><Chip tone={e.name === 'Live' ? 'success' : 'info'}>{e.name === 'Live' ? 'In use' : 'For trying changes'}</Chip></div>
          <div className="t-small t-muted">{e.about}</div>
          <dl className="kv"><dt>Address</dt><dd>{e.url}</dd><dt>Records</dt><dd>{e.data}</dd><dt>Version</dt><dd>{e.version}</dd><dt>Last updated</dt><dd>{e.updated}</dd></dl>
        </div>))}</div>
    </>
  )
}

function Retention() {
  const s = useStore()
  const r = s.retention
  const [edit, setEdit] = useState<number | null>(null)
  const [approving, setApproving] = useState(false)
  return (
    <div className="grid g-main-side" style={{ alignItems: 'start' }}>
      <div className="col" style={{ gap: 16 }}>
        {r.status === 'Approved' ? <AlertBanner tone="success" title="Approved">Approved by {r.approvedBy}. Changes now need a new approval.</AlertBanner>
          : <AlertBanner tone="warning" title="Waiting for approval">These are suggestions. Nothing is removed until CORLIVA’s owner (and legal advice) approves them.</AlertBanner>}
        <div className="card"><CardHead title="How long records are kept" sub="Nothing is ever deleted early. After this time, records are removed with notice to the agency." action={r.status !== 'Approved' && <Button size="sm" icon={ClipboardCheck} onClick={() => setApproving(true)}>Record approval</Button>} />
          <div className="table-wrap"><table className="tbl"><thead><tr><th>Records</th><th>Kept for</th><th /></tr></thead>
            <tbody>{r.rules.map((x, k) => <tr key={x.what}><td className="t-medium">{x.what}</td><td>{x.keep}</td><td style={{ textAlign: 'right' }}>{r.status !== 'Approved' && <Button size="sm" variant="ghost" icon={Pencil} onClick={() => setEdit(k)}>Change</Button>}</td></tr>)}</tbody></table></div></div>
      </div>
      <div className="card"><CardHead title="Why it matters" /><div className="card-body col t-small" style={{ gap: 6 }}><span>Care, pay and billing records have to be kept for a set time by law.</span><span>Audit history can never be changed, even by you.</span><span>Closed agencies keep their records read-only until this time is up.</span></div></div>
      {edit !== null && <EditRule k={edit} onClose={() => setEdit(null)} />}
      {approving && <ApproveRetention onClose={() => setApproving(false)} />}
    </div>
  )
}

function EditRule({ k, onClose }: { k: number; onClose: () => void }) {
  const s = useStore()
  const rule = s.retention.rules[k]
  const [keep, setKeep] = useState(rule.keep)
  const [reason, setReason] = useState('')
  const [tried, setTried] = useState(false)
  return (
    <Modal title={`How long to keep: ${rule.what}`} onClose={onClose} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={() => {
      setTried(true); if (!keep.trim() || keep.trim() === rule.keep || reason.trim().length < 5) return
      s.setRetention({ ...s.retention, rules: s.retention.rules.map((x, j) => j === k ? { ...x, keep: keep.trim() } : x) })
      s.log({ type: 'System', action: 'Changed how long records are kept', record: rule.what, before: rule.keep, after: keep.trim(), reason: reason.trim() }); s.toast('Saved.'); onClose()
    }}>Save</Button></>}>
      <Field label="Kept for" required error={tried && (!keep.trim() || keep.trim() === rule.keep) ? 'Enter a different time.' : undefined}><Input value={keep} onChange={e => setKeep(e.target.value)} /></Field>
      <Field label="Reason" required error={tried && reason.trim().length < 5 ? 'Please write a short reason.' : undefined}><Textarea value={reason} onChange={e => setReason(e.target.value)} placeholder="For example: Illinois asks for 10 years" /></Field>
    </Modal>
  )
}

function ApproveRetention({ onClose }: { onClose: () => void }) {
  const s = useStore()
  const [who, setWho] = useState('')
  const [date, setDate] = useState(TODAY)
  const [tried, setTried] = useState(false)
  return (
    <Modal title="Record approval" sub="Who approved how long records are kept?" onClose={onClose} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button icon={ShieldCheck} onClick={() => {
      setTried(true); if (who.trim().length < 3 || !date || date > TODAY) return
      s.setRetention({ ...s.retention, status: 'Approved', approvedBy: `${who.trim()} on ${longDate(date)}` })
      s.log({ type: 'System', action: 'Recorded approval of how long records are kept', record: 'Keeping records', after: `Approved by ${who.trim()}` }); s.toast('Approval recorded.'); onClose()
    }}>Record approval</Button></>}>
      <Field label="Approved by" required error={tried && who.trim().length < 3 ? 'Who approved it?' : undefined}><Input value={who} onChange={e => setWho(e.target.value)} placeholder="Name and role" /></Field>
      <Field label="Date" required><Input type="date" max={TODAY} value={date} onChange={e => setDate(e.target.value)} /></Field>
      <div className="row t-small t-muted" style={{ gap: 6 }}><ClipboardCheck size={14} />Kept in Audit history.</div>
    </Modal>
  )
}
