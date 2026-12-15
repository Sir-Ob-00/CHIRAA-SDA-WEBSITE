import { useEffect, useState } from 'react'

const storageKey = 'chiraa.dashboard.appearance'
export const defaultDashboardPreferences = { sidebarCollapsed: false, showWatermark: true, watermarkOpacity: 20, reduceMotion: false }

function normalize(value = {}) {
  return {
    sidebarCollapsed: value.sidebarCollapsed === true,
    showWatermark: value.showWatermark !== false,
    watermarkOpacity: Number.isFinite(value.watermarkOpacity) ? Math.min(40, Math.max(5, value.watermarkOpacity)) : 20,
    reduceMotion: value.reduceMotion === true,
  }
}

function readPreferences() {
  try { return normalize(JSON.parse(window.localStorage.getItem(storageKey)) || {}) }
  catch { return { ...defaultDashboardPreferences } }
}

export function useDashboardPreferences() {
  const [preferences, setPreferences] = useState(readPreferences)
  useEffect(() => {
    const update = () => setPreferences(readPreferences())
    window.addEventListener('dashboard-appearance', update)
    window.addEventListener('storage', update)
    return () => { window.removeEventListener('dashboard-appearance', update); window.removeEventListener('storage', update) }
  }, [])
  const save = patch => {
    const next = normalize({ ...readPreferences(), ...patch })
    window.localStorage.setItem(storageKey, JSON.stringify(next))
    window.dispatchEvent(new Event('dashboard-appearance'))
    return next
  }
  return [preferences, save]
}
