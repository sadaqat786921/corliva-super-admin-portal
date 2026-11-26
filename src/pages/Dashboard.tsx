import { useNavigate } from 'react-router-dom'
import { Building2, Receipt, Plug, Server, CheckCircle2, ChevronRight, KeyRound, Archive, Eye, Hourglass, ClipboardCheck, AlertTriangle, Mail } from 'lucide-react'
import { useStore, fmtDate } from '../data/store'
import { TODAY, AgencyStatus } from '../data/seed'
import { daysBetween, daysLate, failureOpen, in30, invState, money, plural, setupDone, statusTone, supportOpen } from '../data/platform'
import { Button, CardHead, Chip, ChipTone, PageHead, StatTile } from '../components/ui'

const STATUSES: AgencyStatus[] = ['Active', 'Trial', 'Payment late', 'Paused', 'Closed']

export default function Dashboard() {
  const s = useStore()
  const nav = useNavigate()
  const hour = new Date().getHours()
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const late = s.subInvoices.filter(i => invState(i) === 'Late').sort((a, b) => daysLate(b) - daysLate(a))
  const lateAmt = late.reduce((a, i) => a + i.amount, 0)
  const live = s.agencies.filter(a => a.status !== 'Closed')
  const settingUp = s.agencies.filter(a => a.status === 'Trial' && setupDone(a) < 4)
  const trialsEnding = s.agencies.filter(a => a.status === 'Trial' && a.trialEnds && a.trialEnds <= in30)
  const invitesWaiting = s.agencies.filter(a => a.status !== 'Closed' && a.admin.status === 'Invited')
  const renewals = s.agencies.filter(a => (a.status === 'Active' || a.status === 'Payment late') && a.renews >= TODAY && a.renews <= in30)
    .filter(a => !s.subInvoices.some(i => i.agencyId === a.id && i.from === a.renews && !i.cancelled)).sort((a, b) => a.renews.localeCompare(b.renews))
  const problems = s.integrations.filter(i => i.status === 'Problem')
  const fails = s.failures.filter(failureOpen)
  const newErrors = s.errors.filter(e => e.state === 'New')
  const badBackup = s.backups.slice(0, 7).find(b => b.state === 'Failed')
  const support = s.agencies.flatMap(a => a.support.filter(supportOpen).map(x => ({ a, x })))
  const restores = s.restores.filter(r => r.state === 'Waiting for second check')
  const healthIssues = problems.length + newErrors.length + (badBackup ? 1 : 0)

  type Q = { icon: typeof Receipt; tone: ChipTone; title: string; sub: string; chip: string; action: string; to: string }
  const queue: Q[] = [
    ...late.map(i => ({ icon: Receipt, tone: 'danger' as const, title: `Subscription payment late: ${s.agency(i.agencyId)?.name}`, sub: `${i.id} · ${money(i.amount)} · was due ${fmtDate(i.due, { day: 'numeric', month: 'short' })}`, chip: `${daysLate(i)} days late`, action: 'Open', to: `/subscriptions/${i.id}?from=/` })),
    ...problems.map(i => ({ icon: Plug, tone: 'danger' as const, title: `${i.name} has a problem`, sub: i.detail, chip: 'Problem', action: 'Open', to: `/integrations/${i.id}?from=/` })),
    ...(fails.length ? [{ icon: Mail, tone: 'warning' as const, title: `${plural(fails.length, 'message')} not delivered`, sub: [...new Set(fails.map(f => f.channel))].join(', '), chip: 'Retry or close', action: 'Open', to: '/integrations?tab=problems' }] : []),
    ...restores.map(r => ({ icon: Archive, tone: 'warning' as const, title: `Restore asked for: ${r.agencyId === 'all' ? 'whole platform' : s.agency(r.agencyId)?.name}`, sub: `${r.reason} · needs a second Platform Admin to check`, chip: 'Waiting', action: 'Open', to: '/system?tab=backups' })),
    ...(badBackup ? [{ icon: Archive, tone: 'warning' as const, title: 'A backup failed this week', sub: `${badBackup.when} · the backups after it finished`, chip: 'Look into it', action: 'Open', to: '/system?tab=backups' }] : []),
    ...(newErrors.length ? [{ icon: AlertTriangle, tone: 'warning' as const, title: `${plural(newErrors.length, 'new error')} to look at`, sub: newErrors.map(e => e.area).join(', '), chip: 'Monitoring', action: 'Open', to: '/system?tab=monitoring' }] : []),
    ...invitesWaiting.map(a => ({ icon: Mail, tone: 'info' as const, title: `Agency Admin hasn’t set up their account: ${a.name}`, sub: `${a.admin.name} · ${a.admin.email}`, chip: 'Invite sent', action: 'Open', to: `/agencies/${a.id}?from=/` })),
    ...settingUp.map(a => ({ icon: Hourglass, tone: 'info' as const, title: `Still setting up: ${a.name}`, sub: `${setupDone(a)} of 4 set-up steps done · trial ends ${fmtDate(a.trialEnds ?? '', { day: 'numeric', month: 'short' })}`, chip: 'Trial', action: 'Open', to: `/agencies/${a.id}?from=/` })),
    ...renewals.map(a => ({ icon: Receipt, tone: 'info' as const, title: `Renewal coming up: ${a.name}`, sub: `${s.plan(a.planId)?.name} plan · renews ${fmtDate(a.renews, { day: 'numeric', month: 'short' })} · no invoice sent yet`, chip: `In ${daysBetween(TODAY, a.renews)} days`, action: 'Send invoice', to: '/subscriptions?tab=renewals' })),
    ...(s.permissions.status !== 'Signed off' ? [{ icon: KeyRound, tone: 'warning' as const, title: `Permissions version ${s.permissions.version} needs sign-off`, sub: 'Changes don’t reach agencies until it’s signed off', chip: 'Draft', action: 'Open', to: '/roles' }] : []),
    ...(s.retention.status !== 'Approved' ? [{ icon: ClipboardCheck, tone: 'warning' as const, title: 'How long records are kept still needs approval', sub: 'Needed before going live with real agencies', chip: 'Waiting for approval', action: 'Open', to: '/system?tab=retention' }] : []),
    ...support.map(({ a, x }) => ({ icon: Eye, tone: 'info' as const, title: `Support access open: ${a.name}`, sub: `${x.reason} · until ${x.ends.split(', ')[1]}`, chip: 'View only', action: 'Open', to: `/agencies/${a.id}?tab=support&from=/` })),
  ]

  return (
    <>
      <PageHead title="My work" crumb="My work" />
      <section className="hero">
        <div className="t-display" style={{ fontSize: 24 }}>{greet}, {s.me.name.split(' ')[0]}</div>
        <div style={{ opacity: .92, marginTop: 4 }}>Every agency on CORLIVA, their subscriptions, and how the platform is running.</div>
        {healthIssues > 0 ? <button className="hero-note" onClick={() => nav('/system?tab=monitoring')}><AlertTriangle size={15} />{plural(healthIssues, 'thing')} to look at in how the platform is running.</button>
          : <span className="hero-note"><CheckCircle2 size={15} />The platform is running well.</span>}
        <img src="./images/corliva-symbol-light.svg" alt="" aria-hidden />
      </section>
      <div className="grid g-4">
        <StatTile icon={Building2} tone="info" label="Agencies using CORLIVA" value={live.length} foot={`${s.agencies.filter(a => a.status === 'Active').length} active · ${s.agencies.filter(a => a.status === 'Trial').length} on trial · ${s.agencies.filter(a => a.status === 'Payment late').length} late · ${s.agencies.filter(a => a.status === 'Paused').length} paused`} onClick={() => nav('/agencies')} />
        <StatTile icon={Receipt} tone={late.length ? 'danger' : 'success'} label="Late subscription payments" value={money(lateAmt)} foot={`${plural(late.length, 'invoice')} late`} chip={late.length ? { tone: 'danger', text: 'Follow up' } : { tone: 'success', text: 'None late' }} onClick={() => nav('/subscriptions?tab=late')} />
        <StatTile icon={Building2} tone="info" label="Renewals in 30 days" value={renewals.length + trialsEnding.length} foot={`${plural(renewals.length, 'renewal')} · ${plural(trialsEnding.length, 'trial')} ending`} onClick={() => nav('/subscriptions?tab=renewals')} />
        <StatTile icon={Server} tone={healthIssues ? 'warning' : 'success'} label="How the platform is running" value={healthIssues ? plural(healthIssues, 'issue') : 'All good'} foot={`${plural(fails.length, 'message')} not delivered`} onClick={() => nav('/system?tab=monitoring')} />
      </div>
      <div className="grid g-main-side" style={{ alignItems: 'start' }}>
        <div className="card">
          <CardHead title="Needs you now" sub="Most urgent first. Each item stays until it’s sorted." />
          <div className="card-body">{queue.length === 0 ? <div className="row t-small" style={{ gap: 8 }}><CheckCircle2 size={16} color="var(--status-success)" />You’re all caught up.</div> : queue.map((q, k) => (
            <div key={k} className="list-row">
              <div className={`stat-icon tone-${q.tone}`} style={{ width: 34, height: 34 }}><q.icon size={16} /></div>
              <div className="grow"><div className="t-medium">{q.title}</div><div className="t-caption t-muted">{q.sub}</div></div>
              <Chip tone={q.tone}>{q.chip}</Chip>
              <Button size="sm" variant="secondary" onClick={() => nav(q.to)}>{q.action}</Button>
            </div>))}</div>
        </div>
        <div className="col" style={{ gap: 16 }}>
          <div className="card">
            <CardHead title="Agencies by status" action={<button className="link-btn" onClick={() => nav('/agencies')}>Open</button>} />
            <div className="card-body col" style={{ gap: 8 }}>{STATUSES.map(st => (
              <button key={st} className="list-row clickable-row" style={{ width: '100%', textAlign: 'left', marginTop: 0 }} onClick={() => nav(`/agencies?status=${encodeURIComponent(st)}`)}>
                <span className="grow t-small">{st}</span><Chip tone={statusTone[st]}>{s.agencies.filter(a => a.status === st).length}</Chip><ChevronRight size={14} />
              </button>))}</div>
          </div>
          <div className="card">
            <CardHead title="Trials" action={<button className="link-btn" onClick={() => nav('/agencies?status=Trial')}>Open</button>} />
            <div className="card-body col" style={{ gap: 8 }}>{s.agencies.filter(a => a.status === 'Trial').length === 0 ? <div className="t-small t-muted">No agencies on trial.</div>
              : s.agencies.filter(a => a.status === 'Trial').map(a => (
                <button key={a.id} className="list-row clickable-row" style={{ width: '100%', textAlign: 'left', marginTop: 0 }} onClick={() => nav(`/agencies/${a.id}?from=/`)}>
                  <span className="grow"><span className="t-small t-medium" style={{ display: 'block' }}>{a.name}</span><span className="t-caption t-muted">{setupDone(a)} of 4 set-up steps · ends {fmtDate(a.trialEnds ?? '', { day: 'numeric', month: 'short' })}</span></span><ChevronRight size={14} />
                </button>))}</div>
          </div>
          <div className="card">
            <CardHead title="Latest changes" action={<button className="link-btn" onClick={() => nav('/audit')}>Audit history</button>} />
            <div className="card-body col" style={{ gap: 10 }}>{s.audit.slice(0, 5).map(e => (
              <div key={e.id} className="t-small"><div><b>{e.action}</b> · {e.record}</div><div className="t-caption t-muted">{e.actor} · {e.at}</div></div>))}</div>
          </div>
        </div>
      </div>
    </>
  )
}
