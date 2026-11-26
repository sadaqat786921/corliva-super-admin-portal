import { ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

/** Where "Back" goes: the ?from= the user came from, or a sensible default. */
export function useFrom(fallback: string, fallbackLabel: string) {
  const [params] = useSearchParams()
  const from = params.get('from') || fallback
  const LABELS: [string, string][] = [['/agencies/', 'Agency'], ['/agencies', 'Agencies'], ['/users/', 'Person'], ['/users', 'People'], ['/plans', 'Plans'], ['/subscriptions', 'Subscriptions'], ['/integrations', 'Connections'], ['/system', 'System'], ['/roles', 'Roles and permissions'], ['/audit', 'Audit history']]
  const label = from === '/' ? 'My work' : LABELS.find(([p]) => from.startsWith(p))?.[1] ?? fallbackLabel
  return { from, label }
}

export function DetailHead({ back, title, chips, sub, crumb, actions, lead }: { back: { from: string; label: string }; title: ReactNode; chips?: ReactNode; sub?: ReactNode; crumb: string; actions?: ReactNode; lead?: ReactNode }) {
  return (
    <div className="page-head">
      <div>
        <Link to={back.from} className="row t-small t-medium" style={{ gap: 6, marginBottom: 8 }}><ArrowLeft size={15} />{back.label}</Link>
        <div className="row wrap" style={{ gap: 12 }}>{lead}<div><div className="row wrap" style={{ gap: 10 }}><h1 className="t-h1">{title}</h1>{chips}</div>{sub && <div className="t-small t-muted" style={{ marginTop: 4 }}>{sub}</div>}</div></div>
        <div className="crumbs"><Link to="/">Home</Link><span>/</span><Link to={back.from}>{back.label}</Link><span>/</span><span>{crumb}</span></div>
      </div>
      {actions && <div className="actions">{actions}</div>}
    </div>
  )
}

/** A history list (who, when, what). */
export function HistoryList({ items, empty = 'No changes yet.' }: { items: { by: string; at: string; text: string }[]; empty?: string }) {
  if (!items.length) return <div className="t-small t-muted">{empty}</div>
  return <div className="col" style={{ gap: 0 }}>{[...items].reverse().map((h, i) => (
    <div key={i} className="list-row" style={{ marginTop: 0, borderRadius: 0, borderLeft: 0, borderRight: 0, borderTop: i ? undefined : 0 }}>
      <div className="grow"><div className="t-small">{h.text}</div><div className="t-caption t-muted">{h.by} · {h.at}</div></div>
    </div>))}</div>
}
