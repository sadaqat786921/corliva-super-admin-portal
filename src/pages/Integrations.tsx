import { Fragment, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Plug, RefreshCw, Pencil, Power, RotateCcw, CheckCircle2, MailX, ChevronRight } from 'lucide-react'
import { useStore, stampNow } from '../data/store'
import { FEATURES, Failure, Integration } from '../data/seed'
import { failureOpen, intTone, plural } from '../data/platform'
import { AlertBanner, Button, CardHead, Chip, ChipTone, EmptyState, Field, Input, Modal, PageHead, ReasonDialog, Tabs, Textarea } from '../components/ui'
import { DetailHead, useFrom } from '../components/PlatformBits'

const CHANNEL: Record<string, Failure['channel']> = { email: 'Email', sms: 'Text message', whatsapp: 'WhatsApp', evv: 'State EVV' }
const FEATURE_FOR: Record<string, string[]> = { sms: ['sms'], whatsapp: ['whatsapp'], evv: ['evv'], ai: ['aiAssistant', 'aiScan', 'aiWorkload'] }
const failTone: Record<Failure['state'], ChipTone> = { Failed: 'danger', 'Gave up': 'danger', 'Sent on retry': 'success', 'Dealt with': 'neutral' }

export default function Integrations() {
  const s = useStore()
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'problems' ? 'problems' : 'connections'
  const open = s.failures.filter(failureOpen)
  return (
    <>
      <PageHead title="Connections" crumb="Connections" sub="Services CORLIVA uses to send emails, texts and visit records, and the AI provider. Set up once for the whole platform." />
      <div className="card"><div style={{ padding: '0 16px' }}><Tabs value={tab} onChange={t => setParams(t === 'connections' ? {} : { tab: t })} tabs={[{ id: 'connections', label: 'Connections', count: s.integrations.length }, { id: 'problems', label: 'Not delivered', count: open.length }]} /></div></div>
      {tab === 'connections' ? <div className="grid g-2">{s.integrations.map(i => (
        <button key={i.id} className="card card-pad clickable-row col" style={{ textAlign: 'left', gap: 8, alignItems: 'stretch' }} onClick={() => nav(`/integrations/${i.id}`)}>
          <div className="row between"><span className="row t-h3" style={{ gap: 8 }}><Plug size={18} />{i.name}</span><Chip tone={intTone[i.status]}>{i.status}</Chip></div>
          <div className="t-small t-muted">{i.about}</div>
          <div className="t-small">{i.detail}</div>
          <div className="row between t-caption t-muted"><span>Last checked {i.lastCheck}</span><span className="row" style={{ gap: 4 }}>Open<ChevronRight size={13} /></span></div>
        </button>))}</div>
        : <FailureList list={s.failures} />}
    </>
  )
}

export function FailureList({ list }: { list: Failure[] }) {
  const s = useStore()
  const [closing, setClosing] = useState<Failure | null>(null)
  const sorted = [...list].sort((a, b) => Number(failureOpen(b)) - Number(failureOpen(a)))
  const retry = (f: Failure) => {
    const stillBad = f.channel === 'State EVV'
    s.setFailures(x => x.map(y => y.id === f.id ? { ...y, tries: y.tries + 1, state: stillBad ? 'Gave up' : 'Sent on retry' } : y))
    s.log({ type: 'Connections', action: `Tried again: ${f.what}`, record: f.channel, agencyId: f.agencyId, after: stillBad ? 'Still refused' : 'Sent' })
    s.toast(stillBad ? `Still refused: ${f.error}. The agency needs to fix it.` : 'Sent.', stillBad ? 'danger' : 'success')
  }
  return (
    <div className="card">
      <CardHead title="Messages and records not delivered" sub="CORLIVA tries up to 3 times on its own. Try again once the cause is fixed, or close it after telling the agency." />
      <div className="card-body">{sorted.length === 0 ? <EmptyState icon={CheckCircle2} title="Everything was delivered" text="Nothing is waiting." /> : sorted.map(f => (
        <div key={f.id} className="list-row">
          <MailX size={18} color={failureOpen(f) ? 'var(--status-danger)' : 'var(--text-muted)'} />
          <div className="grow"><div className="t-medium">{f.channel} · {f.what}</div><div className="t-caption t-muted">{s.agency(f.agencyId)?.name} · {f.when} · {f.error} · tried {plural(f.tries, 'time')}</div></div>
          <Chip tone={failTone[f.state]}>{f.state}</Chip>
          {failureOpen(f) && <><Button size="sm" variant="secondary" icon={RotateCcw} onClick={() => retry(f)}>Try again</Button><Button size="sm" variant="ghost" onClick={() => setClosing(f)}>Close</Button></>}
        </div>))}</div>
      {closing && <ReasonDialog title="Close this?" text="It won’t be tried again. Say what you did — for example, that the agency was told." confirm="Close" placeholder="For example: told Marcus the caregiver needs a state ID" onClose={() => setClosing(null)}
        onConfirm={r => { s.setFailures(x => x.map(y => y.id === closing.id ? { ...y, state: 'Dealt with', note: r } : y)); s.log({ type: 'Connections', action: `Closed not-delivered item: ${closing.what}`, record: closing.channel, agencyId: closing.agencyId, reason: r }); s.toast('Closed.'); setClosing(null) }} />}
    </div>
  )
}

export function IntegrationDetail() {
  const s = useStore()
  const { id } = useParams()
  const back = useFrom('/integrations', 'Connections')
  const i = s.integrations.find(x => x.id === id)
  const [dialog, setDialog] = useState<null | 'edit' | 'off'>(null)
  if (!i) return <div className="card"><EmptyState icon={Plug} tone="info" title="We can’t find that connection" text="" action={<Link className="btn btn-primary" to="/integrations">Back to Connections</Link>} /></div>
  const using = s.agencies.filter(a => a.status !== 'Closed' && (FEATURE_FOR[i.id] ? a.features.some(f => FEATURE_FOR[i.id].includes(f)) : true))
  const fails = s.failures.filter(f => f.channel === CHANNEL[i.id])
  const hist = s.audit.filter(e => e.type === 'Connections' && e.record === i.name)
  const patch = (p: Partial<Integration>) => s.setIntegrations(x => x.map(y => y.id === i.id ? { ...y, ...p } : y))
  const check = () => {
    const ok = i.status !== 'Waiting for approval' && i.status !== 'Not connected' && !(i.id === 'evv' && fails.some(failureOpen))
    patch({ lastCheck: stampNow(), ...(ok && i.status === 'Problem' ? { status: 'Connected', detail: 'Working again' } : {}) })
    s.log({ type: 'Connections', action: 'Checked connection', record: i.name, after: ok ? 'Working' : i.status })
    s.toast(ok ? `${i.name} is working.` : i.status === 'Waiting for approval' ? 'Still waiting for approval.' : `${i.name} still has a problem.`, ok ? 'success' : 'warning')
  }
  return (
    <>
      <DetailHead back={back} crumb={i.name} title={i.name} chips={<Chip tone={intTone[i.status]}>{i.status}</Chip>} sub={i.about}
        actions={<><Button variant="secondary" icon={RefreshCw} onClick={check}>Check now</Button><Button variant="secondary" icon={Pencil} onClick={() => setDialog('edit')}>Change settings</Button>
          {i.id !== 'email' && (i.status === 'Not connected' ? <Button icon={Power} onClick={() => { patch({ status: i.id === 'whatsapp' ? 'Waiting for approval' : 'Connected', detail: 'Connected' }); s.log({ type: 'Connections', action: 'Connected', record: i.name }); s.toast(`${i.name} connected.`) }}>Connect</Button> : <Button variant="danger" icon={Power} onClick={() => setDialog('off')}>Disconnect</Button>)}</>} />
      {i.status === 'Problem' && <AlertBanner tone="danger" title="Something is wrong">{i.detail}. See “Not delivered” below.</AlertBanner>}
      {i.status === 'Waiting for approval' && <AlertBanner tone="warning" title="Waiting for approval">{i.detail}. Agencies can’t switch this on until it’s approved.</AlertBanner>}
      {i.id === 'email' && <AlertBanner tone="info" title="Email can’t be switched off">Invites, password resets and security alerts need it.</AlertBanner>}
      <div className="grid g-main-side" style={{ alignItems: 'start' }}>
        <div className="col" style={{ gap: 16 }}>
          <div className="card"><CardHead title="Settings" /><div className="card-body"><dl className="kv">{i.settings.map(x => <Fragment key={x.label}><dt>{x.label}</dt><dd>{x.value}</dd></Fragment>)}<dt>Last checked</dt><dd>{i.lastCheck}</dd></dl></div></div>
          {CHANNEL[i.id] && <FailureList list={fails} />}
        </div>
        <div className="col" style={{ gap: 16 }}>
          <div className="card"><CardHead title={FEATURE_FOR[i.id] ? 'Agencies using it' : 'Used by'} /><div className="card-body">{using.length === 0 ? <div className="t-small t-muted">No agency has it switched on.</div> : using.map(a => (
            <Link key={a.id} to={`/agencies/${a.id}?tab=features&from=/integrations/${i.id}`} className="list-row clickable-row" style={{ color: 'inherit' }}><span className="grow t-small t-medium">{a.name}</span>{FEATURE_FOR[i.id] && <span className="t-caption t-muted">{a.features.filter(f => FEATURE_FOR[i.id].includes(f)).map(f => FEATURES.find(x => x.id === f)?.name).join(', ')}</span>}</Link>))}</div></div>
          <div className="card"><CardHead title="Changes" /><div className="card-body col" style={{ gap: 8 }}>{hist.length === 0 ? <div className="t-small t-muted">No changes yet.</div> : hist.map(e => <div key={e.id} className="t-small">{e.action}{e.reason ? `: ${e.reason}` : ''}<div className="t-caption t-muted">{e.actor} · {e.at}</div></div>)}</div></div>
        </div>
      </div>
      {dialog === 'edit' && <EditSettings i={i} onClose={() => setDialog(null)} />}
      {dialog === 'off' && <ReasonDialog title={`Disconnect ${i.name}?`} text={`Nothing more is sent through it. ${using.length ? `${plural(using.length, 'agency', 'agencies')} using it will lose it.` : ''}`} confirm="Disconnect" danger onClose={() => setDialog(null)}
        onConfirm={r => { patch({ status: 'Not connected', detail: 'Disconnected' }); s.log({ type: 'Connections', action: 'Disconnected', record: i.name, reason: r }); s.toast(`${i.name} disconnected.`); setDialog(null) }} />}
    </>
  )
}

function EditSettings({ i, onClose }: { i: Integration; onClose: () => void }) {
  const s = useStore()
  const [vals, setVals] = useState(i.settings.map(x => x.value))
  const [reason, setReason] = useState('')
  const [tried, setTried] = useState(false)
  const changed = i.settings.filter((x, k) => x.value !== vals[k].trim())
  const err = vals.some(v => !v.trim()) ? 'Every setting needs a value.' : !changed.length ? 'Nothing has changed.' : reason.trim().length < 5 ? 'Please write a short reason.' : ''
  return (
    <Modal wide title={`Change ${i.name} settings`} sub={i.id === 'ai' ? 'What the AI provider may see must match what CORLIVA agreed with agencies.' : 'Saved for the whole platform.'} onClose={onClose} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={() => {
      setTried(true); if (err) return
      s.setIntegrations(x => x.map(y => y.id === i.id ? { ...y, settings: y.settings.map((z, k) => ({ ...z, value: vals[k].trim() })) } : y))
      s.log({ type: 'Connections', action: 'Changed settings', record: i.name, before: changed.map(x => `${x.label}: ${x.value}`).join('; '), after: changed.map(x => `${x.label}: ${vals[i.settings.indexOf(x)].trim()}`).join('; '), reason: reason.trim() })
      s.toast('Settings saved.'); onClose()
    }}>Save settings</Button></>}>
      {tried && err && <AlertBanner tone="danger" title="Not saved">{err}</AlertBanner>}
      <div className="grid g-2">{i.settings.map((x, k) => <Field key={x.label} label={x.label}><Input value={vals[k]} onChange={e => setVals(v => v.map((y, j) => j === k ? e.target.value : y))} /></Field>)}</div>
      <Field label="Reason" required><Textarea value={reason} onChange={e => setReason(e.target.value)} /></Field>
    </Modal>
  )
}
