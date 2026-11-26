import { useCallback, useEffect, useMemo, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutGrid, Building2, Users, Receipt, Layers, KeyRound, Plug, Server, History, SlidersHorizontal, LogOut, ShieldCheck,
  Search, ChevronDown, Calendar, Bell, RotateCcw, UserRound,
} from 'lucide-react'
import { useStore, fmtDate, resetDemoData } from '../data/store'
import { TODAY } from '../data/seed'
import { failureOpen, invState } from '../data/platform'
import { ConfirmDialog, Toasts, useClickOutside } from './ui'

const NAV = [
  { section: 'Overview', items: [{ to: '/', label: 'My work', icon: LayoutGrid, end: true }] },
  { section: 'Agencies', items: [
    { to: '/agencies', label: 'Agencies', icon: Building2, badge: 'setup' },
    { to: '/users', label: 'People', icon: Users },
    { to: '/subscriptions', label: 'Subscriptions', icon: Receipt, badge: 'late' },
    { to: '/plans', label: 'Plans', icon: Layers },
  ] },
  { section: 'Platform', items: [
    { to: '/roles', label: 'Roles and permissions', icon: KeyRound, badge: 'roles' },
    { to: '/integrations', label: 'Connections', icon: Plug, badge: 'conn' },
    { to: '/system', label: 'System', icon: Server, badge: 'system' },
    { to: '/audit', label: 'Audit history', icon: History },
  ] },
  { section: 'Other', items: [{ to: '/settings', label: 'Settings', icon: SlidersHorizontal }] },
]

export default function Shell() {
  const s = useStore()
  const nav = useNavigate()
  const [confirmOut, setConfirmOut] = useState(false)
  const lastBackupFailed = s.backups.slice(0, 7).some(b => b.state === 'Failed')
  const badges: Record<string, number> = {
    setup: s.agencies.filter(a => a.status === 'Trial').length,
    late: s.subInvoices.filter(i => invState(i) === 'Late').length,
    roles: s.permissions.status === 'Signed off' ? 0 : 1,
    conn: s.integrations.filter(i => i.status === 'Problem').length + s.failures.filter(failureOpen).length,
    system: s.errors.filter(e => e.state === 'New').length + (lastBackupFailed ? 1 : 0) + (s.retention.status === 'Approved' ? 0 : 1),
  }
  const live = s.agencies.filter(a => a.status !== 'Closed').length
  return (
    <div className="shell">
      <aside className="sidebar" aria-label="Main menu">
        <div className="sidebar-logo"><img src="./images/corliva-logo-white.svg" alt="CORLIVA" /></div>
        <button className="agency-switch" onClick={() => nav('/agencies')} aria-label="All agencies">
          <span className="agency-avatar">CO</span>
          <span className="grow">
            <span style={{ display: 'block', fontWeight: 500, fontSize: 13 }}>CORLIVA platform</span>
            <span style={{ display: 'block', fontSize: 11, opacity: .85 }}>{live} agencies using it</span>
          </span>
        </button>
        <nav>
          {NAV.map(g => (
            <div key={g.section}>
              <div className="nav-section">{g.section}</div>
              {g.items.map(it => (
                <NavLink key={it.to} to={it.to} end={'end' in it ? it.end : false} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                  <it.icon />{it.label}
                  {'badge' in it && it.badge && badges[it.badge] > 0 && <span className="nav-badge">{badges[it.badge]}</span>}
                </NavLink>
              ))}
            </div>
          ))}
          <button className="nav-item" onClick={() => setConfirmOut(true)}><LogOut />Log Out</button>
        </nav>
      </aside>
      <main className="main">
        <Header />
        <Outlet />
      </main>
      <Toasts />
      {confirmOut && <ConfirmDialog title="Log out of CORLIVA?" text="You will need your email, password and security code to sign back in." confirm="Log out" onClose={() => setConfirmOut(false)} onConfirm={() => { s.signOut(); nav('/login') }} />}
    </div>
  )
}

function Header() {
  const s = useStore()
  const nav = useNavigate()
  const loc = useLocation()
  const [open, setOpen] = useState<null | 'bell' | 'me' | 'search'>(null)
  const close = useCallback(() => setOpen(null), [])
  const ref = useClickOutside<HTMLDivElement>(open !== null, close)
  const [q, setQ] = useState('')
  const [resetting, setResetting] = useState(false)
  useEffect(() => { setOpen(null); setQ('') }, [loc.pathname, loc.search])

  const results = useMemo(() => {
    const q2 = q.trim().toLowerCase()
    if (q2.length < 2) return []
    const r: { label: string; sub: string; to: string }[] = []
    s.agencies.filter(a => a.name.toLowerCase().includes(q2) || a.admin.name.toLowerCase().includes(q2)).forEach(a => r.push({ label: a.name, sub: `Agency · ${a.status} · ${s.plan(a.planId)?.name} plan`, to: `/agencies/${a.id}` }))
    s.users.filter(u => u.name.toLowerCase().includes(q2) || u.email.toLowerCase().includes(q2)).forEach(u => r.push({ label: u.name, sub: `${u.role} · ${s.agency(u.agencyId)?.name}`, to: `/users/${u.id}` }))
    s.subInvoices.filter(i => i.id.toLowerCase().includes(q2)).forEach(i => r.push({ label: i.id, sub: `Subscription invoice · ${s.agency(i.agencyId)?.name} · ${invState(i)}`, to: `/subscriptions/${i.id}` }))
    return r.slice(0, 8)
  }, [q, s.agencies, s.users, s.subInvoices])

  const unread = s.inbox.filter(n => !n.read).length
  const go = (to: string) => { setOpen(null); setQ(''); nav(to) }

  return (
    <header className="header" ref={ref}>
      <div style={{ position: 'relative' }}>
        <div className="search" style={{ width: 300 }}>
          <Search />
          <input aria-label="Search" placeholder="Search agencies, people, invoices" value={q} onChange={e => { setQ(e.target.value); setOpen('search') }} onFocus={() => setOpen('search')} onKeyDown={e => { if (e.key === 'Enter' && results[0]) go(results[0].to) }} />
        </div>
        {open === 'search' && q.trim().length >= 2 && (
          <div className="popover" style={{ left: 0, right: 'auto', width: 360 }}>
            {results.length === 0 ? <div className="t-small t-muted" style={{ padding: 12 }}>Nothing found for “{q}”.</div>
              : results.map(r => <button key={r.to + r.label} className="menu-item" onClick={() => go(r.to)}><Search /><span><span style={{ display: 'block', fontWeight: 500 }}>{r.label}</span><span className="t-caption t-muted">{r.sub}</span></span></button>)}
          </div>)}
      </div>
      <div className="header-spacer" />
      <div className="header-chip" title="Platform time zone: Central Time"><Calendar size={16} />{fmtDate(TODAY, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</div>

      <div style={{ position: 'relative' }}>
        <button className="icon-btn" aria-label={`Alerts, ${unread} unread`} onClick={() => setOpen(open === 'bell' ? null : 'bell')}><Bell size={18} />{unread > 0 && <span className="dot" />}</button>
        {open === 'bell' && (
          <div className="popover" style={{ width: 380 }}>
            <div className="row between" style={{ padding: '6px 10px 8px' }}><span className="t-strong">Alerts</span><button className="link-btn" disabled={!unread} onClick={() => s.setInbox(i => i.map(n => ({ ...n, read: true })))}>Mark all as read</button></div>
            {s.inbox.map(n => (
              <button key={n.id} className="menu-item" style={{ alignItems: 'flex-start' }} onClick={() => { s.setInbox(i => i.map(x => x.id === n.id ? { ...x, read: true } : x)); go(n.link) }}>
                <span style={{ width: 8, height: 8, borderRadius: 4, marginTop: 6, flexShrink: 0, background: n.read ? 'transparent' : `var(--status-${n.tone})` }} />
                <span><span style={{ display: 'block', fontWeight: n.read ? 400 : 600 }}>{n.title}</span><span className="t-caption t-muted">{n.body} · {n.at}</span></span>
              </button>))}
            <div className="t-caption t-muted" style={{ padding: '8px 10px 4px' }}>Reading an alert doesn’t fix the problem — it stays on your list until it’s sorted.</div>
          </div>)}
      </div>

      <div style={{ position: 'relative' }}>
        <button className="profile-btn" onClick={() => setOpen(open === 'me' ? null : 'me')} aria-expanded={open === 'me'}>
          <span className="avatar">{s.me.initials}</span>
          <span><span style={{ display: 'block', fontWeight: 600, fontSize: 13 }}>{s.me.name}</span><span className="t-caption t-muted">{s.me.role}</span></span>
          <ChevronDown size={14} />
        </button>
        {open === 'me' && (
          <div className="popover">
            <button className="menu-item" onClick={() => go('/settings')}><UserRound />My profile</button>
            <button className="menu-item" onClick={() => go('/settings?tab=security')}><ShieldCheck />Password & security</button>
            <button className="menu-item" onClick={() => { setOpen(null); setResetting(true) }}><RotateCcw />Reset demo data</button>
            <div className="menu-sep" />
            <button className="menu-item danger" onClick={() => { s.signOut(); go('/login') }}><LogOut />Log out</button>
          </div>)}
      </div>
      {resetting && <ConfirmDialog title="Reset demo data?" text="All changes you made in this preview will be removed and the original sample data comes back. You stay signed in." confirm="Reset demo data" danger onClose={() => setResetting(false)} onConfirm={resetDemoData} />}
    </header>
  )
}
