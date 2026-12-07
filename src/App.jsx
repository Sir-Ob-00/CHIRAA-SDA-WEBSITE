import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'

const WebsiteApp = lazy(() => import('./website/WebsiteApp'))
const DashboardApp = lazy(() => import('./dashboard/DashboardApp'))

export default function App() {
  return (
    <Suspense fallback={<p role="status" className="p-6">Loading…</p>}>
      <Routes>
        <Route path="/cdsdac/*" element={<DashboardApp />} />
        <Route path="/*" element={<WebsiteApp />} />
      </Routes>
    </Suspense>
  )
}
