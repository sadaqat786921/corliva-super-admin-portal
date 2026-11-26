import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Users as UsersIcon, Search, Send, KeyRound, LogOut, UserX, UserCheck, Repeat, ShieldCheck, ShieldAlert } from 'lucide-react'
import { useStore } from '../data/store'
import { Role } from '../data/seed'
import { Button, CardHead, Chip, EmptyState, Field, Modal, PageHead, Pager, ReasonDialog, Select, Textarea, AlertBanner, usePaged, ConfirmDialog } from '../components/ui'
import { DetailHead, HistoryList, useFrom } from '../components/PlatformBits'

const ROLES: Role[] = ['Agency Admin', 'Care Coordinator', 'Care Supervisor', 'Director of Nursing', 'HR Officer', 'Finance Officer']
const statusChip = (st: string) => <Chip tone={st === 'Active' ? 'success' : st === 'Invited' ? 'warning' : 'neutral'}>{st === 'Invited' ? 'Invite sent' : st}</Chip>

export default function Users() {
  const s = useStore()
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState('')
  const agency = params.get('agency') ?? ''
  const role = params.get('role') ?? ''
  const status = params.get('status') ?? ''
  const setP = (k: string, v: string) => { const p = new URLSearchParams(params); if (v) p.set(k, v); else p.delete(k); setParams(p, { replace: true }) }
  const list = s.users.filter(u => (!agency || u.agencyId === agency) && (!role || u.role === role) && (!status || u.status === status) && (!q.trim() || (u.name + ' ' + u.email).toLowerCase().includes(q.trim().toLowerCase())))
  const pg = usePaged(list, 12)
  const qs = params.toString()
  return (
    <>
      <PageHead title="People" crumb="People" sub="Office staff at every agency who sign in to CORLIVA. Use this to help with sign-in problems — each agency’s Agency Admin manages its own team." />
      <div className="card">
        <div className="toolbar">
          <div className="search"><Search /><input aria-label="Search people" placeholder="Search by name or email" value={q} onChange={e => setQ(e.target.value)} /></div>
          <div style={{ width: 210 }}><Select aria-label="Agency" value={agency} onChange={e => setP('agency', e.target.value)} options={[{ value: '', label: 'All agencies' }, ...s.agencies.map(a => ({ value: a.id, label: a.name }))]} /></div>
          <div style={{ width: 190 }}><Select aria-label="Role" value={role} onChange={e => setP('role', e.target.value)} options={[{ value: '', label: 'All roles' }, ...ROLES]} /></div>
          <div style={{ width: 160 }}><Select aria-label="Status" value={status} onChange={e => setP('status', e.target.value)} options={[{ value: '', label: 'Any status' }, { value: 'Active', label: 'Active' }, { value: 'Invited', label: 'Invite sent' }, { value: 'Switched off', label: 'Switched off' }]} /></div>
          <span className="t-small t-muted" style={{ marginLeft: 'auto' }}>{list.length} people</span>
        </div>
        {list.length === 0 ? <EmptyState icon={UsersIcon} tone="info" title="Nobody found" text="Try a different search or filter." /> : <div className="table-wrap"><table className="tbl">
          <thead><tr><th>Name</th><th>Agency</th><th>Role</th><th>Branch</th><th>Status</th><th>Security code</th><th>Last used</th></tr></thead>
          <tbody>{pg.slice.map(u => { const a = s.agency(u.agencyId); return (
            <tr key={u.id} className="clickable" onClick={() => nav(`/users/${u.id}?from=${encodeURIComponent('/users' + (qs ? '?' + qs : ''))}`)}>
              <td><div className="t-medium">{u.name}</div><div className="t-caption t-muted">{u.email}</div></td>
              <td className="t-small">{a?.name}{a && (a.status === 'Paused' || a.status === 'Closed') && <div className="t-caption" style={{ color: 'var(--status-warning)' }}>Agency {a.status.toLowerCase()}</div>}</td>
              <td className="t-small">{u.role}</td><td className="t-small">{u.branch}</td><td>{statusChip(u.status)}</td>
              <td className="t-small">{u.twoStep ? 'Set up' : <span className="t-muted">Not set up</span>}</td><td className="t-small t-muted">{u.lastActive}</td>
            </tr>) })}</tbody></table></div>}
        <Pager {...pg.pager} />
      </div>
    </>
  )
}

export function UserDetail() {
  const s = useStore()
  const nav = useNavigate()
  const { id } = useParams()
  const back = useFrom('/users', 'People')
  const u = s.users.find(x => x.id === id)
  const [dialog, setDialog] = useState<null | 'off' | 'on' | 'role' | 'reset' | 'signout'>(null)
  if (!u) return <div className="card"><EmptyState icon={UsersIcon} tone="info" title="We can’t find that person" text="The link may be old." action={<Link className="btn btn-primary" to="/users">Back to People</Link>} /></div>
  const a = s.agency(u.agencyId)!
  const blocked = a.status === 'Paused' || a.status === 'Closed'
  const otherAdmins = s.users.filter(x => x.agencyId === u.agencyId && x.id !== u.id && x.role === 'Agency Admin' && x.status === 'Active')
  const lastAdmin = u.role === 'Agency Admin' && u.status === 'Active' && otherAdmins.length === 0
  const needsTwoStep = s.security.twoStepFor.includes(u.role)
  const audit = s.audit.filter(e => e.type === 'User' && e.record.startsWith(u.name + ' ('))
  return (
    <>
      <DetailHead back={back} crumb={u.name} title={u.name} chips={statusChip(u.status)} sub={`${u.role} · ${a.name} · ${u.branch}`} lead={<span className="avatar lg">{u.name.split(' ').map(w => w[0]).join('').slice(0, 2)}</span>}
        actions={a.status === 'Closed' ? null : <>
          {u.status === 'Invited' && <Button icon={Send} onClick={() => { s.changeUser(u.id, { lastActive: 'Invite sent again' }, 'Invite sent again.', { action: 'Resent invite' }); s.toast(`Invite sent again to ${u.email}.`) }}>Resend invite</Button>}
          {u.status === 'Active' && <Button variant="secondary" icon={KeyRound} onClick={() => setDialog('reset')}>Send password reset</Button>}
          {u.status === 'Active' && <Button variant="secondary" icon={LogOut} onClick={() => setDialog('signout')}>Sign out everywhere</Button>}
          {u.status !== 'Switched off' && <Button variant="secondary" icon={Repeat} onClick={() => setDialog('role')}>Change role</Button>}
          {u.status === 'Switched off' ? <Button icon={UserCheck} onClick={() => setDialog('on')}>Switch back on</Button> : <Button variant="danger" icon={UserX} onClick={() => setDialog('off')}>Switch off</Button>}
        </>} />
      {blocked && <AlertBanner tone="warning" title={`${u.name} can’t sign in right now`}>{a.name} is {a.status.toLowerCase()}. <Link to={`/agencies/${a.id}`}>Open the agency</Link>.</AlertBanner>}
      {u.status === 'Switched off' && <AlertBanner tone="info" title="Switched off">They can’t sign in. Everything they did is kept, with their name on it.</AlertBanner>}
      {lastAdmin && <AlertBanner tone="info" title={`The only active Agency Admin at ${a.name}`}>They can’t be switched off or moved to another role until there’s another Agency Admin — otherwise nobody could manage the agency.</AlertBanner>}
      <div className="grid g-main-side" style={{ alignItems: 'start' }}>
        <div className="col" style={{ gap: 16 }}>
          <div className="card"><CardHead title="Details" /><div className="card-body"><dl className="kv">
            <dt>Name</dt><dd>{u.name}</dd><dt>Email</dt><dd>{u.email}</dd><dt>Agency</dt><dd><Link to={`/agencies/${a.id}?tab=people`}>{a.name}</Link></dd><dt>Role</dt><dd>{u.role}</dd><dt>Branch</dt><dd>{u.branch}</dd><dt>Last used</dt><dd>{u.lastActive}</dd>
          </dl><div className="t-caption t-muted" style={{ marginTop: 10 }}>Their name, phone and branch are kept up to date by the agency’s Agency Admin.</div></div></div>
          <div className="card"><CardHead title="History" /><div className="card-body"><HistoryList items={[...audit.slice().reverse().map(e => ({ by: e.actor, at: e.at, text: e.action + (e.reason ? `: ${e.reason}` : '') + (e.before || e.after ? ` (${e.before ?? '—'} → ${e.after ?? '—'})` : '') }))]} empty="No changes made from the platform." /></div></div>
        </div>
        <div className="card"><CardHead title="Signing in" /><div className="card-body col" style={{ gap: 12 }}>
          <div className="row" style={{ gap: 10 }}>{u.twoStep ? <ShieldCheck size={18} color="var(--status-success)" /> : <ShieldAlert size={18} color="var(--status-warning)" />}<div className="grow"><div className="t-small t-medium">Security code by text</div><div className="t-caption t-muted">{u.twoStep ? 'Set up' : needsTwoStep ? `Required for ${u.role}s — they must set it up next time they sign in` : 'Not set up'}</div></div></div>
          <div className="t-small"><b>Password:</b> {u.status === 'Invited' ? 'Not chosen yet — waiting for them to open the invite' : 'Set'}</div>
          <div className="t-caption t-muted">You can never see anyone’s password. A reset sends them a link to choose a new one.</div>
        </div></div>
      </div>

      {dialog === 'off' && (lastAdmin ? <ConfirmDialog title="Can’t switch off the only Agency Admin" text={`Invite another Agency Admin for ${a.name} first, from the agency’s People tab.`} confirm="Open the agency" onClose={() => setDialog(null)} onConfirm={() => { setDialog(null); nav(`/agencies/${a.id}?tab=people`) }} />
        : <ReasonDialog title={`Switch off ${u.name}?`} text="They can’t sign in from now on and are signed out everywhere. Their work stays, with their name on it." confirm="Switch off" danger placeholder="For example: agency told us she left on 10 Nov" onClose={() => setDialog(null)}
          onConfirm={r => { s.changeUser(u.id, { status: 'Switched off' }, `Switched off: ${r}`, { action: 'Switched off', before: u.status, after: 'Switched off', reason: r }); s.toast(`${u.name} switched off.`); setDialog(null) }} />)}
      {dialog === 'on' && <ReasonDialog title={`Switch ${u.name} back on?`} text="They can sign in again with their old password." confirm="Switch back on" onClose={() => setDialog(null)}
        onConfirm={r => { s.changeUser(u.id, { status: 'Active' }, `Switched back on: ${r}`, { action: 'Switched back on', before: 'Switched off', after: 'Active', reason: r }); s.toast(`${u.name} can sign in again.`); setDialog(null) }} />}
      {dialog === 'role' && <RoleDialog id={u.id} lastAdmin={lastAdmin} onClose={() => setDialog(null)} />}
      {dialog === 'reset' && <ConfirmDialog title="Send a password reset?" text={`A link goes to ${u.email}. Their old password stops working once they choose a new one.`} confirm="Send reset link" onClose={() => setDialog(null)} onConfirm={() => { s.changeUser(u.id, {}, 'Password reset link sent.', { action: 'Sent password reset' }); s.toast(`Reset link sent to ${u.email}.`); setDialog(null) }} />}
      {dialog === 'signout' && <ConfirmDialog title="Sign out everywhere?" text={`${u.name} is signed out on every phone and computer and must sign in again with their password and security code.`} confirm="Sign out everywhere" onClose={() => setDialog(null)} onConfirm={() => { s.changeUser(u.id, {}, 'Signed out everywhere.', { action: 'Signed out everywhere' }); s.toast(`${u.name} signed out everywhere.`); setDialog(null) }} />}
    </>
  )
}

function RoleDialog({ id, lastAdmin, onClose }: { id: string; lastAdmin: boolean; onClose: () => void }) {
  const s = useStore()
  const u = s.users.find(x => x.id === id)!
  const [role, setRole] = useState<Role>(u.role)
  const [reason, setReason] = useState('')
  const [tried, setTried] = useState(false)
  const err = role === u.role ? 'Choose a different role.' : lastAdmin ? `${u.name} is the only Agency Admin. Invite another one first.` : reason.trim().length < 5 ? 'Say why — normally the Agency Admin changes roles.' : ''
  return (
    <Modal title={`Change ${u.name}’s role`} sub="What they can see and do changes the next time they open a page. The change is kept in Audit history." onClose={onClose} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={() => {
      setTried(true); if (err) return
      s.changeUser(u.id, { role }, `Role changed from ${u.role} to ${role}: ${reason.trim()}`, { action: 'Changed role', before: u.role, after: role, reason: reason.trim() }); s.toast(`${u.name} is now ${role}.`); onClose()
    }}>Change role</Button></>}>
      {tried && err && <AlertBanner tone="danger" title="Not changed">{err}</AlertBanner>}
      <Field label="New role"><Select value={role} onChange={e => setRole(e.target.value as Role)} options={ROLES} /></Field>
      <Field label="Reason" required><Textarea value={reason} onChange={e => setReason(e.target.value)} placeholder="For example: Fred asked us — Daniel is now the South Branch supervisor" /></Field>
    </Modal>
  )
}
