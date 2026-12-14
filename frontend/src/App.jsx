import { lazy, Suspense } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import LoadingState from './components/LoadingState'

const WebsiteApp = lazy(() => import('./website/WebsiteApp'))
const DashboardApp = lazy(() => import('./dashboard/DashboardApp'))

export default function App() {
  const dashboard = useLocation().pathname.startsWith('/cdsdac')
  return (
    <Suspense fallback={<LoadingState fullScreen title={dashboard ? 'Preparing your workspace' : 'Welcome'} />}>
      <Routes>
        <Route path="/cdsdac/*" element={<DashboardApp />} />
        <Route path="/*" element={<WebsiteApp />} />
      </Routes>
    </Suspense>
  )
}
