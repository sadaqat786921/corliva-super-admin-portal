import { useState } from 'react'
import { KeyRound, Pencil, Save, X, ClipboardCheck, Lock } from 'lucide-react'
import { useStore, longDate, stampNow } from '../data/store'
import { ACTIONS, AREAS, Action, PermissionSet, TODAY } from '../data/seed'
import { AlertBanner, Button, CardHead, Chip, Field, Input, Modal, PageHead, Select, Textarea } from '../components/ui'
import { HistoryList } from '../components/PlatformBits'

const ROLE_LIST = ['Agency Admin', 'Care Coordinator', 'Care Supervisor', 'Director of Nursing', 'HR Officer', 'Finance Officer', 'Caregiver', 'Client / Family']
const ACTION_ABOUT: Record<Action, string> = { Read: 'See it', Create: 'Add new', Edit: 'Change', Approve: 'Approve or sign off', Export: 'Download', Admin: 'Set up and manage' }
/** Locked so an agency can never lock itself out, and families never see more than their own. */
const locked = (role: string, area: string, action: Action) => (role === 'Agency Admin' && area === 'Users and roles') || (role === 'Client / Family' && !['Read', 'Create'].includes(action))

export default function Roles() {
  const s = useStore()
  const [role, setRole] = useState(ROLE_LIST[0])
  const [draft, setDraft] = useState<PermissionSet['grid'] | null>(null)
  const [saving, setSaving] = useState(false)
  const [signing, setSigning] = useState(false)
  const pm = s.permissions
  const grid = draft ?? pm.grid
  const prev = s.permissionVersions[s.permissionVersions.length - 1]
  const has = (g: PermissionSet['grid'], r: string, a: string, x: Action) => (g[r]?.[a] ?? []).includes(x)
  const diff = (a: PermissionSet['grid'], b: PermissionSet['grid']) => ROLE_LIST.flatMap(r => AREAS.flatMap(ar => ACTIONS.filter(x => has(a, r, ar, x) !== has(b, r, ar, x)).map(x => `${r} · ${ar} · ${x}: ${has(b, r, ar, x) ? 'allowed' : 'not allowed'}`)))
  const draftChanges = draft ? diff(pm.grid, draft) : []
  const sinceSigned = pm.status !== 'Signed off' && prev ? diff(prev.grid, pm.grid) : []
  const flip = (ar: string, x: Action) => setDraft(g => { const base = g ?? pm.grid; const cur = base[role]?.[ar] ?? []; return { ...base, [role]: { ...base[role], [ar]: cur.includes(x) ? cur.filter(y => y !== x) : [...cur, x] } } })
  const changedCell = (ar: string, x: Action) => (draft && has(pm.grid, role, ar, x) !== has(draft, role, ar, x)) || (!draft && prev && pm.status !== 'Signed off' && has(prev.grid, role, ar, x) !== has(pm.grid, role, ar, x))
  return (
    <>
      <PageHead title="Roles and permissions" crumb="Roles and permissions" sub="What each role can do at every agency. Seeing, adding, changing, approving, downloading and managing are kept separate."
        actions={!draft && <><Button variant="secondary" icon={Pencil} onClick={() => setDraft(JSON.parse(JSON.stringify(pm.grid)))}>Edit permissions</Button>{pm.status !== 'Signed off' && <Button icon={ClipboardCheck} onClick={() => setSigning(true)}>Record sign-off</Button>}</>} />
      {pm.status === 'Signed off'
        ? <AlertBanner tone="success" title={`Version ${pm.version} · signed off`}>Signed off by {pm.signedBy} on {longDate(pm.signedOn ?? '')}. This is what every agency uses.</AlertBanner>
        : <AlertBanner tone="warning" title={`Version ${pm.version} · waiting for sign-off`}>Agencies keep using version {prev?.version ?? pm.version - 1} until someone from the agencies signs these changes off ({sinceSigned.length} change{sinceSigned.length === 1 ? '' : 's'}).</AlertBanner>}
      {draft && <AlertBanner tone="info" title="You’re editing" action={<div className="row" style={{ gap: 8 }}><Button size="sm" variant="secondary" icon={X} onClick={() => setDraft(null)}>Cancel</Button><Button size="sm" icon={Save} disabled={!draftChanges.length} onClick={() => setSaving(true)}>Save as version {pm.version + 1}</Button></div>}>
        {draftChanges.length ? `${draftChanges.length} change${draftChanges.length === 1 ? '' : 's'} so far.` : 'Tick or untick boxes. Locked boxes can’t change.'} Saving makes a new version that needs sign-off.</AlertBanner>}
      <div className="card">
        <div className="toolbar"><div style={{ width: 240 }}><Select aria-label="Role" value={role} onChange={e => setRole(e.target.value)} options={ROLE_LIST} /></div>
          <span className="t-small t-muted">{AREAS.filter(ar => (grid[role]?.[ar] ?? []).length).length} of {AREAS.length} areas</span></div>
        <div className="table-wrap"><table className="tbl">
          <thead><tr><th>Area</th>{ACTIONS.map(x => <th key={x} style={{ textAlign: 'center' }} title={ACTION_ABOUT[x]}>{x === 'Read' ? 'See' : x === 'Create' ? 'Add' : x === 'Edit' ? 'Change' : x === 'Export' ? 'Download' : x === 'Admin' ? 'Manage' : 'Approve'}</th>)}</tr></thead>
          <tbody>{AREAS.map(ar => (
            <tr key={ar}><td className="t-medium">{ar}</td>{ACTIONS.map(x => { const v = has(grid, role, ar, x); const lk = locked(role, ar, x); return (
              <td key={x} style={{ textAlign: 'center', background: changedCell(ar, x) ? 'var(--status-warning-soft)' : undefined }}>
                {draft && !lk ? <input type="checkbox" aria-label={`${role} ${ar} ${x}`} checked={v} onChange={() => flip(ar, x)} style={{ width: 18, height: 18, accentColor: 'var(--action-primary)' }} />
                  : lk && !v ? <Lock size={13} color="var(--text-muted)" /> : v ? <Chip tone="success">Yes</Chip> : <span className="t-muted">—</span>}
              </td>) })}</tr>))}</tbody>
        </table></div>
        <div className="t-caption t-muted" style={{ padding: '10px 16px' }}>Highlighted boxes are changes not signed off yet. Locked: an Agency Admin always manages users and roles, and families can only see and send requests. Each person also only sees their own branch where the role says so.</div>
      </div>
      <div className="grid g-2" style={{ alignItems: 'start' }}>
        <div className="card"><CardHead title="What each word means" /><div className="card-body col t-small" style={{ gap: 6 }}>{ACTIONS.map(x => <span key={x}><b>{x === 'Read' ? 'See' : x === 'Create' ? 'Add' : x === 'Edit' ? 'Change' : x === 'Export' ? 'Download' : x === 'Admin' ? 'Manage' : 'Approve'}</b> — {ACTION_ABOUT[x].toLowerCase()}</span>)}</div></div>
        <div className="card"><CardHead title="Versions" /><div className="card-body"><HistoryList items={pm.history} /></div></div>
      </div>
      {saving && <SaveVersion changes={draftChanges} onClose={() => setSaving(false)} onSave={r => {
        s.setPermissionVersions(v => pm.status === 'Signed off' ? [...v, pm] : v)
        s.setPermissions({ version: pm.version + 1, status: 'Draft — waiting for sign-off', grid: draft!, history: [...pm.history, { by: s.me.name, at: stampNow(), text: `Version ${pm.version + 1} saved (${draftChanges.length} changes): ${r}` }] })
        s.log({ type: 'Permissions', action: `Saved permissions version ${pm.version + 1}`, record: `Version ${pm.version + 1}`, after: draftChanges.join('; '), reason: r })
        setDraft(null); setSaving(false); s.toast(`Version ${pm.version + 1} saved. It needs sign-off before agencies get it.`)
      }} />}
      {signing && <SignOff onClose={() => setSigning(false)} />}
    </>
  )
}

function SaveVersion({ changes, onClose, onSave }: { changes: string[]; onClose: () => void; onSave: (r: string) => void }) {
  const [r, setR] = useState('')
  const [tried, setTried] = useState(false)
  return (
    <Modal wide title="Save the new version" sub="It won’t reach agencies until it’s signed off." onClose={onClose} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button icon={Save} onClick={() => { setTried(true); if (r.trim().length >= 5) onSave(r.trim()) }}>Save version</Button></>}>
      <div className="col t-small" style={{ gap: 4, maxHeight: 180, overflow: 'auto' }}>{changes.map(c => <span key={c}>• {c}</span>)}</div>
      <Field label="Reason" required error={tried && r.trim().length < 5 ? 'Please write a short reason.' : undefined}><Textarea value={r} onChange={e => setR(e.target.value)} placeholder="For example: agencies asked that HR can download caregiver lists" /></Field>
    </Modal>
  )
}

function SignOff({ onClose }: { onClose: () => void }) {
  const s = useStore()
  const [who, setWho] = useState('')
  const [date, setDate] = useState(TODAY)
  const [tried, setTried] = useState(false)
  const pm = s.permissions
  return (
    <Modal title={`Record sign-off of version ${pm.version}`} sub="Who agreed these permissions for the agencies? Once recorded, every agency uses this version." onClose={onClose} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button icon={ClipboardCheck} onClick={() => {
      setTried(true); if (who.trim().length < 3 || !date || date > TODAY) return
      s.setPermissions({ ...pm, status: 'Signed off', signedBy: who.trim(), signedOn: date, history: [...pm.history, { by: s.me.name, at: stampNow(), text: `Version ${pm.version} signed off by ${who.trim()}.` }] })
      s.log({ type: 'Permissions', action: 'Recorded sign-off of permissions', record: `Version ${pm.version}`, after: `Signed off by ${who.trim()}` })
      s.toast(`Version ${pm.version} is now used by every agency.`); onClose()
    }}>Record sign-off</Button></>}>
      <Field label="Signed off by" required helper="Name and agency." error={tried && who.trim().length < 3 ? 'Who signed it off?' : undefined}><Input value={who} onChange={e => setWho(e.target.value)} placeholder="For example: Fred Morgan (Royality Home Care)" /></Field>
      <Field label="Date" required error={tried && (!date || date > TODAY) ? 'Choose a date, not in the future.' : undefined}><Input type="date" max={TODAY} value={date} onChange={e => setDate(e.target.value)} /></Field>
      <div className="row t-small t-muted" style={{ gap: 6 }}><KeyRound size={14} />Kept in Audit history.</div>
    </Modal>
  )
}
