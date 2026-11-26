import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { History, Search, Download, Lock } from 'lucide-react'
import { useStore } from '../data/store'
import { downloadCsv } from '../data/platform'
import { Button, EmptyState, PageHead, Pager, Select, usePaged } from '../components/ui'

export default function Audit() {
  const s = useStore()
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState('')
  const agency = params.get('agency') ?? ''
  const type = params.get('type') ?? ''
  const setP = (k: string, v: string) => { const p = new URLSearchParams(params); if (v) p.set(k, v); else p.delete(k); setParams(p, { replace: true }) }
  const types = [...new Set(s.audit.map(e => e.type))].sort()
  const list = s.audit.filter(e => (!agency || e.agencyId === agency) && (!type || e.type === type) && (!q.trim() || [e.action, e.record, e.actor, e.reason, e.before, e.after].join(' ').toLowerCase().includes(q.trim().toLowerCase())))
  const pg = usePaged(list, 15)
  const csv = () => {
    downloadCsv(`corliva-audit-history.csv`, ['When', 'Who', 'What', 'Record', 'Type', 'Agency', 'Before', 'After', 'Reason'], list.map(e => [e.at, e.actor, e.action, e.record, e.type, e.agencyId ? s.agency(e.agencyId)?.name ?? '' : 'Platform', e.before ?? '', e.after ?? '', e.reason ?? '']))
    s.log({ type: 'Audit history', action: `Downloaded audit history (${list.length} rows)`, record: 'Audit history' }); s.toast('Download started.')
  }
  return (
    <>
      <PageHead title="Audit history" crumb="Audit history" sub="Every change made from the platform: who, when, what it was before and after, and why. It can’t be changed or deleted — by anyone." actions={<Button variant="secondary" icon={Download} disabled={!list.length} onClick={csv}>Download (CSV)</Button>} />
      <div className="card">
        <div className="toolbar">
          <div className="search"><Search /><input aria-label="Search audit history" placeholder="Search what, who or reason" value={q} onChange={e => setQ(e.target.value)} /></div>
          <div style={{ width: 210 }}><Select aria-label="Agency" value={agency} onChange={e => setP('agency', e.target.value)} options={[{ value: '', label: 'All agencies and platform' }, ...s.agencies.map(a => ({ value: a.id, label: a.name }))]} /></div>
          <div style={{ width: 180 }}><Select aria-label="Type" value={type} onChange={e => setP('type', e.target.value)} options={[{ value: '', label: 'All types' }, ...types]} /></div>
          <span className="row t-small t-muted" style={{ marginLeft: 'auto', gap: 6 }}><Lock size={13} />Read only</span>
        </div>
        {list.length === 0 ? <EmptyState icon={History} tone="info" title="Nothing found" text="Try another search or filter." /> : <div className="table-wrap"><table className="tbl">
          <thead><tr><th>When</th><th>Who</th><th>What</th><th>Record</th><th>Before → after</th><th>Reason</th></tr></thead>
          <tbody>{pg.slice.map(e => (
            <tr key={e.id}>
              <td className="t-small" style={{ whiteSpace: 'nowrap' }}>{e.at}</td><td className="t-small">{e.actor}</td>
              <td><div className="t-medium">{e.action}</div><div className="t-caption t-muted">{e.type}{e.agencyId ? ` · ${s.agency(e.agencyId)?.name}` : ''}</div></td>
              <td className="t-small">{e.record}</td>
              <td className="t-small">{e.before || e.after ? <>{e.before && <span className="t-muted">{e.before}</span>}{e.before && e.after && ' → '}{e.after}</> : <span className="t-muted">—</span>}</td>
              <td className="t-small">{e.reason ?? <span className="t-muted">—</span>}</td>
            </tr>))}</tbody></table></div>}
        <Pager {...pg.pager} />
      </div>
    </>
  )
}
