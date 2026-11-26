import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Receipt, Wallet, Send, XCircle, Undo2, Bell, Printer } from 'lucide-react'
import { useStore, fmtDate, longDate, stampNow } from '../data/store'
import { SubInvoice, TODAY, addDays, PLATFORM } from '../data/seed'
import { InvState, statusTone, daysBetween, daysLate, in30, invState, invTone, money, plural } from '../data/platform'
import { AlertBanner, Button, CardHead, Chip, EmptyState, Field, Input, Modal, PageHead, Pager, ReasonDialog, Select, StatTile, Tabs, usePaged } from '../components/ui'
import { DetailHead, useFrom } from '../components/PlatformBits'

type Tab = 'waiting' | 'late' | 'paid' | 'cancelled' | 'renewals'
const TAB_STATE: Record<Exclude<Tab, 'renewals'>, InvState> = { waiting: 'Waiting for payment', late: 'Late', paid: 'Paid', cancelled: 'Cancelled' }
const METHODS = ['Bank transfer', 'Card payment (taken outside CORLIVA)', 'Cheque']

/** Make the next month's invoice for an agency (used for renewals). */
export function useSendInvoice() {
  const s = useStore()
  return (agencyId: string) => {
    const a = s.agency(agencyId)!
    const planId = a.nextPlan && a.nextPlan.from <= a.renews ? a.nextPlan.planId : a.planId
    const p = s.plan(planId)!
    const n = Math.max(...s.subInvoices.map(i => Number(i.id.slice(4)))) + 1
    const inv: SubInvoice = { id: 'SUB-' + n, agencyId, planId, from: a.renews, to: addDays(daysBetween(TODAY, a.renews) + 29), amount: p.price, sent: TODAY, due: a.renews }
    s.setSubInvoices(x => [...x, inv])
    s.changeAgency(agencyId, () => ({}), `Renewal invoice ${inv.id} sent (${money(p.price)}, ${p.name}).`, { type: 'Subscription', action: 'Sent renewal invoice', record: inv.id, after: money(p.price) })
    s.toast(`${inv.id} sent to ${a.email}.`)
    return inv.id
  }
}

export default function Subscriptions() {
  const s = useStore()
  const nav = useNavigate()
  const send = useSendInvoice()
  const [params, setParams] = useSearchParams()
  const tab = (['waiting', 'late', 'paid', 'cancelled', 'renewals'].includes(params.get('tab') ?? '') ? params.get('tab') : 'waiting') as Tab
  const by = (st: InvState) => s.subInvoices.filter(i => invState(i) === st)
  const renewals = s.agencies.filter(a => (a.status === 'Active' || a.status === 'Payment late') && a.renews <= in30 && a.renews >= addDays(-60) && !s.subInvoices.some(i => i.agencyId === a.id && i.from === a.renews && !i.cancelled)).sort((a, b) => a.renews.localeCompare(b.renews))
  const trials = s.agencies.filter(a => a.status === 'Trial' && a.trialEnds && a.trialEnds <= in30)
  const list = tab === 'renewals' ? [] : by(TAB_STATE[tab]).sort((a, b) => tab === 'late' ? daysLate(b) - daysLate(a) : b.sent.localeCompare(a.sent))
  const pg = usePaged(list, 10)
  const paid90 = s.subInvoices.filter(i => i.paid && i.paid.date >= addDays(-90)).reduce((a, i) => a + i.amount, 0)
  const monthly = s.agencies.filter(a => a.status === 'Active' || a.status === 'Payment late').reduce((a, x) => a + (s.plan(x.planId)?.price ?? 0), 0)
  return (
    <>
      <PageHead title="Subscriptions" crumb="Subscriptions" sub={`What each agency pays to use CORLIVA. Money arrives outside CORLIVA (bank, card or cheque) and is recorded here.`} />
      <div className="grid g-4">
        <StatTile icon={Receipt} tone="info" label="Billed each month" value={money(monthly)} foot="Agencies on paid plans" />
        <StatTile icon={Wallet} tone="info" label="Waiting for payment" value={money(by('Waiting for payment').reduce((a, i) => a + i.amount, 0))} foot={plural(by('Waiting for payment').length, 'invoice')} onClick={() => setParams({ tab: 'waiting' })} />
        <StatTile icon={Bell} tone={by('Late').length ? 'danger' : 'success'} label="Late" value={money(by('Late').reduce((a, i) => a + i.amount, 0))} foot={plural(by('Late').length, 'invoice')} onClick={() => setParams({ tab: 'late' })} />
        <StatTile icon={Wallet} tone="success" label="Paid in 90 days" value={money(paid90)} foot={`${plural(renewals.length, 'renewal')} to invoice`} onClick={() => setParams({ tab: 'renewals' })} />
      </div>
      <div className="card">
        <div style={{ padding: '0 16px' }}><Tabs value={tab} onChange={t => setParams(t === 'waiting' ? {} : { tab: t })} tabs={[
          { id: 'waiting', label: 'Waiting for payment', count: by('Waiting for payment').length }, { id: 'late', label: 'Late', count: by('Late').length },
          { id: 'paid', label: 'Paid', count: by('Paid').length }, { id: 'cancelled', label: 'Cancelled', count: by('Cancelled').length }, { id: 'renewals', label: 'Renewals coming up', count: renewals.length + trials.length }]} /></div>
        {tab === 'renewals' ? <div className="card-body">
          {renewals.length + trials.length === 0 ? <EmptyState icon={Receipt} title="Nothing renews in the next 30 days" text="Invoices for renewals show here once they’re due to be sent." /> : <>
            {renewals.map(a => { const p = s.plan(a.nextPlan && a.nextPlan.from <= a.renews ? a.nextPlan.planId : a.planId)!; return (
              <div key={a.id} className="list-row">
                <div className="grow"><Link to={`/agencies/${a.id}?tab=subscription&from=/subscriptions?tab=renewals`} className="t-medium">{a.name}</Link><div className="t-caption t-muted">{p.name} · {money(p.price)} · renews {longDate(a.renews)}{p.id !== a.planId ? ' (new plan)' : ''}</div></div>
                <Chip tone={a.renews < TODAY ? 'danger' : 'info'}>{a.renews < TODAY ? 'Renewal passed' : `In ${daysBetween(TODAY, a.renews)} days`}</Chip>
                <Button size="sm" icon={Send} onClick={() => { const id = send(a.id); nav(`/subscriptions/${id}?from=/subscriptions?tab=renewals`) }}>Send invoice</Button>
              </div>) })}
            {trials.map(a => (
              <div key={a.id} className="list-row">
                <div className="grow"><Link to={`/agencies/${a.id}?from=/subscriptions?tab=renewals`} className="t-medium">{a.name}</Link><div className="t-caption t-muted">Trial of {s.plan(a.planId)?.name} ends {longDate(a.trialEnds ?? '')}</div></div>
                <Chip tone="info">Trial</Chip><Button size="sm" variant="secondary" onClick={() => nav(`/agencies/${a.id}?from=/subscriptions?tab=renewals`)}>Open</Button>
              </div>))}
          </>}</div>
          : list.length === 0 ? <EmptyState icon={Receipt} tone="success" title="Nothing here" text={tab === 'late' ? 'No subscription payment is late.' : 'No invoices in this list.'} />
          : <div className="table-wrap"><table className="tbl">
            <thead><tr><th>Invoice</th><th>Agency</th><th>Plan</th><th>For</th><th>Due</th><th className="num">Amount</th><th>Status</th></tr></thead>
            <tbody>{pg.slice.map(i => (
              <tr key={i.id} className="clickable" onClick={() => nav(`/subscriptions/${i.id}?from=/subscriptions${tab !== 'waiting' ? `?tab=${tab}` : ''}`)}>
                <td className="t-medium">{i.id}</td><td>{s.agency(i.agencyId)?.name}</td><td className="t-small">{s.plan(i.planId)?.name}</td>
                <td className="t-small">{fmtDate(i.from, { day: 'numeric', month: 'short' })} – {fmtDate(i.to, { day: 'numeric', month: 'short' })}</td>
                <td className="t-small">{fmtDate(i.due, { day: 'numeric', month: 'short', year: 'numeric' })}</td><td className="num">{money(i.amount)}</td>
                <td><Chip tone={invTone[invState(i)]}>{invState(i) === 'Late' ? `${daysLate(i)} days late` : invState(i)}</Chip></td>
              </tr>))}</tbody></table></div>}
        {tab !== 'renewals' && <Pager {...pg.pager} />}
      </div>
    </>
  )
}

export function SubscriptionDetail() {
  const s = useStore()
  const { id } = useParams()
  const back = useFrom('/subscriptions', 'Subscriptions')
  const i = s.subInvoices.find(x => x.id === id)
  const [dialog, setDialog] = useState<null | 'pay' | 'cancel' | 'undo' | 'remind'>(null)
  if (!i) return <div className="card"><EmptyState icon={Receipt} tone="info" title="We can’t find that invoice" text="The link may be old." action={<Link className="btn btn-primary" to="/subscriptions">Back to Subscriptions</Link>} /></div>
  const a = s.agency(i.agencyId)!
  const p = s.plan(i.planId)!
  const st = invState(i)
  const hist = s.audit.filter(e => e.record === i.id || (e.type === 'Subscription' && e.after?.includes(i.id))).slice().reverse()
  const update = (patch: Partial<SubInvoice>) => s.setSubInvoices(x => x.map(y => y.id === i.id ? { ...y, ...patch } : y))
  const settleAgency = (paidNow: boolean) => {
    const stillLate = s.subInvoices.some(x => x.agencyId === a.id && x.id !== i.id && invState(x) === 'Late')
    if (paidNow && a.status === 'Payment late' && !stillLate) s.changeAgency(a.id, () => ({ status: 'Active', statusReason: undefined }), `Back to Active: ${i.id} paid.`, { type: 'Agency', action: 'Status changed', before: 'Payment late', after: 'Active' })
    if (!paidNow && a.status === 'Active' && i.due < TODAY) s.changeAgency(a.id, () => ({ status: 'Payment late', statusReason: `Subscription invoice ${i.id} is ${daysLate(i)} days late` }), `Payment late: ${i.id} payment was undone.`, { type: 'Agency', action: 'Status changed', before: 'Active', after: 'Payment late' })
  }
  return (
    <>
      <DetailHead back={back} crumb={i.id} title={i.id} chips={<Chip tone={invTone[st]}>{st === 'Late' ? `${daysLate(i)} days late` : st}</Chip>} sub={`${a.name} · ${p.name} plan · ${money(i.amount)}`}
        actions={<>
          {(st === 'Waiting for payment' || st === 'Late') && <Button icon={Wallet} onClick={() => setDialog('pay')}>Record payment</Button>}
          {st === 'Late' && <Button variant="secondary" icon={Bell} onClick={() => setDialog('remind')}>Send a reminder</Button>}
          {st === 'Paid' && <Button variant="secondary" icon={Undo2} onClick={() => setDialog('undo')}>Undo payment</Button>}
          <Button variant="secondary" icon={Printer} onClick={() => window.print()}>Print</Button>
          {(st === 'Waiting for payment' || st === 'Late') && <Button variant="danger" icon={XCircle} onClick={() => setDialog('cancel')}>Cancel invoice</Button>}
        </>} />
      {st === 'Cancelled' && <AlertBanner tone="info" title="Cancelled">{i.cancelled}. Kept for the record.</AlertBanner>}
      <div className="grid g-main-side" style={{ alignItems: 'start' }}>
        <div className="card card-pad col" style={{ gap: 18 }}>
          <div className="row between wrap" style={{ alignItems: 'flex-start' }}>
            <div><img src="./images/corliva-logo.svg" alt="CORLIVA" style={{ height: 26 }} onError={e => { (e.target as HTMLImageElement).style.display = 'none' }} /><div className="t-caption t-muted" style={{ marginTop: 6 }}>{PLATFORM.name} · {PLATFORM.supportEmail}</div></div>
            <div style={{ textAlign: 'right' }}><div className="t-h3">Invoice {i.id}</div><div className="t-small t-muted">Sent {longDate(i.sent)} · due {longDate(i.due)}</div></div>
          </div>
          <div><div className="t-caption t-muted">Bill to</div><div className="t-medium">{a.legalName}</div><div className="t-small">{a.address}</div><div className="t-small">{a.email}</div></div>
          <table className="tbl"><thead><tr><th>What</th><th>Period</th><th className="num">Amount</th></tr></thead>
            <tbody><tr><td>CORLIVA {p.name} plan</td><td className="t-small">{longDate(i.from)} – {longDate(i.to)}</td><td className="num">{money(i.amount)}</td></tr>
              <tr><td colSpan={2} className="t-strong">Total</td><td className="num t-strong">{money(i.amount)}</td></tr></tbody></table>
          <div className="t-caption t-muted">Pay by bank transfer quoting {i.id}. CORLIVA doesn’t take payments in the app.</div>
        </div>
        <div className="col" style={{ gap: 16 }}>
          <div className="card"><CardHead title="Payment" /><div className="card-body">{i.paid ? <dl className="kv"><dt>Received</dt><dd>{longDate(i.paid.date)}</dd><dt>How</dt><dd>{i.paid.method}</dd><dt>Reference</dt><dd>{i.paid.ref}</dd><dt>Recorded by</dt><dd>{i.paid.by}</dd></dl>
            : <div className="t-small t-muted">{st === 'Cancelled' ? 'Not needed.' : `Not paid yet${st === 'Late' ? ` — ${daysLate(i)} days late` : ''}.`}</div>}</div></div>
          <div className="card"><CardHead title="Agency" action={<Link className="link-btn" to={`/agencies/${a.id}?tab=subscription`}>Open</Link>} /><div className="card-body t-small col" style={{ gap: 4, alignItems: 'flex-start' }}><b>{a.name}</b><span>{a.admin.name} · {a.email}</span><Chip tone={statusTone[a.status]}>{a.status}</Chip></div></div>
          <div className="card"><CardHead title="History" /><div className="card-body col" style={{ gap: 8 }}>
            <div className="t-small">Invoice sent<div className="t-caption t-muted">{longDate(i.sent)}</div></div>
            {hist.map(e => <div key={e.id} className="t-small">{e.action}{e.reason ? `: ${e.reason}` : ''}<div className="t-caption t-muted">{e.actor} · {e.at}</div></div>)}
          </div></div>
        </div>
      </div>
      {dialog === 'pay' && <PayDialog inv={i} onClose={() => setDialog(null)} onDone={() => settleAgency(true)} />}
      {dialog === 'remind' && <Modal title="Send a payment reminder?" sub={`An email goes to ${a.email} and ${a.admin.name}, with the invoice attached.`} onClose={() => setDialog(null)} footer={<><Button variant="secondary" onClick={() => setDialog(null)}>Cancel</Button><Button icon={Bell} onClick={() => { s.changeAgency(a.id, () => ({}), `Reminder sent about ${i.id}.`, { type: 'Subscription', action: 'Sent payment reminder', record: i.id }); s.toast('Reminder sent.'); setDialog(null) }}>Send reminder</Button></>}><p className="t-secondary" style={{ margin: 0 }}>{money(i.amount)} was due on {longDate(i.due)}.</p></Modal>}
      {dialog === 'cancel' && <ReasonDialog title={`Cancel ${i.id}?`} text="Nothing is owed on it any more. It stays in the list as Cancelled." confirm="Cancel invoice" danger placeholder="For example: sent with the wrong plan — a new invoice follows" onClose={() => setDialog(null)}
        onConfirm={r => { update({ cancelled: `Cancelled by ${s.me.name} on ${longDate(TODAY)}: ${r}` }); s.log({ type: 'Subscription', action: 'Cancelled invoice', record: i.id, agencyId: a.id, reason: r }); settleAgency(true); s.toast(`${i.id} cancelled.`); setDialog(null) }} />}
      {dialog === 'undo' && <ReasonDialog title="Undo this payment?" text="Use this if the payment was recorded by mistake or bounced. The invoice goes back to waiting for payment; the old record is kept in history." confirm="Undo payment" danger onClose={() => setDialog(null)}
        onConfirm={r => { s.log({ type: 'Subscription', action: 'Undid payment', record: i.id, agencyId: a.id, before: `${i.paid?.method} ${i.paid?.ref}`, after: 'Not paid', reason: r }); update({ paid: undefined }); settleAgency(false); s.toast('Payment undone.'); setDialog(null) }} />}
    </>
  )
}

function PayDialog({ inv, onClose, onDone }: { inv: SubInvoice; onClose: () => void; onDone: () => void }) {
  const s = useStore()
  const [date, setDate] = useState(TODAY)
  const [method, setMethod] = useState(METHODS[0])
  const [ref, setRef] = useState('')
  const [tried, setTried] = useState(false)
  const errs = { date: !date || date > TODAY ? 'Choose the day it arrived (not in the future).' : '', ref: !ref.trim() ? 'Add the bank or cheque reference.' : '' }
  return (
    <Modal title={`Record payment for ${inv.id}`} sub={`${money(inv.amount)} from ${s.agency(inv.agencyId)?.name}. Only the full amount can be recorded.`} onClose={onClose} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button icon={Wallet} onClick={() => {
      setTried(true); if (errs.date || errs.ref) return
      s.setSubInvoices(x => x.map(y => y.id === inv.id ? { ...y, paid: { date, method, ref: ref.trim(), by: s.me.name } } : y))
      s.log({ type: 'Subscription', action: `Recorded payment ${money(inv.amount)}`, record: inv.id, agencyId: inv.agencyId, after: `${method} · ${ref.trim()}` })
      onDone(); s.toast(`${inv.id} marked as paid.`); onClose()
    }}>Save payment</Button></>}>
      <Field label="Day the money arrived" required error={tried ? errs.date || undefined : undefined}><Input type="date" max={TODAY} value={date} onChange={e => setDate(e.target.value)} /></Field>
      <Field label="How it was paid"><Select value={method} onChange={e => setMethod(e.target.value)} options={METHODS} /></Field>
      <Field label="Reference" required error={tried ? errs.ref || undefined : undefined}><Input value={ref} onChange={e => setRef(e.target.value)} placeholder="For example BANK-8123" /></Field>
      <div className="t-caption t-muted">Recorded {stampNow()} by {s.me.name}.</div>
    </Modal>
  )
}
