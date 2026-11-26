import type { ReactElement } from 'react'
import { HashRouter, Navigate, Route, Routes, Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { StoreProvider, useStore } from './data/store'
import Shell from './components/Shell'
import { EmptyState } from './components/ui'
import { Login, Forgot } from './pages/Auth'
import Dashboard from './pages/Dashboard'
import Agencies, { NewAgency, AgencyDetail } from './pages/Agencies'
import Users, { UserDetail } from './pages/Users'
import Subscriptions, { SubscriptionDetail } from './pages/Subscriptions'
import Plans, { PlanDetail } from './pages/Plans'
import Roles from './pages/Roles'
import Integrations, { IntegrationDetail } from './pages/Integrations'
import System from './pages/System'
import Audit from './pages/Audit'
import Settings from './pages/Settings'

function Guard({ children }: { children: ReactElement }) {
  const s = useStore()
  if (!s.signedIn) return <Navigate to="/login" replace />
  return children
}

function NotFound() {
  return <div className="card"><EmptyState icon={Compass} tone="info" title="We can’t find that page" text="The link may be old, or you may not have access to it." action={<Link className="btn btn-primary" to="/">Go to My work</Link>} /></div>
}

export default function App() {
  return (
    <StoreProvider>
      <HashRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/forgot" element={<Forgot />} />
          <Route element={<Guard><Shell /></Guard>}>
            <Route index element={<Dashboard />} />
            <Route path="agencies" element={<Agencies />} />
            <Route path="agencies/new" element={<NewAgency />} />
            <Route path="agencies/:id" element={<AgencyDetail />} />
            <Route path="users" element={<Users />} />
            <Route path="users/:id" element={<UserDetail />} />
            <Route path="subscriptions" element={<Subscriptions />} />
            <Route path="subscriptions/:id" element={<SubscriptionDetail />} />
            <Route path="plans" element={<Plans />} />
            <Route path="plans/:id" element={<PlanDetail />} />
            <Route path="roles" element={<Roles />} />
            <Route path="integrations" element={<Integrations />} />
            <Route path="integrations/:id" element={<IntegrationDetail />} />
            <Route path="system" element={<System />} />
            <Route path="audit" element={<Audit />} />
            <Route path="settings" element={<Settings />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </HashRouter>
    </StoreProvider>
  )
}
