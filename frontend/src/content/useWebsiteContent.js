import { useEffect, useSyncExternalStore } from 'react'
import { defaultContent } from './defaults'
import { apiData } from '../api/client'
import {
  getContent,
  getRemoteContentStatus,
  setContentFromApi,
  setRemoteContentStatus,
  subscribeContent,
} from './contentStore'

let pendingLoad
let loadedAt = 0

export function refreshWebsiteContent(force = false) {
  if (pendingLoad) {
    if (!force) return pendingLoad
    return pendingLoad.catch(() => {}).then(() => refreshWebsiteContent(true))
  }
  if (!force && loadedAt) return Promise.resolve()
  setRemoteContentStatus('loading')
  pendingLoad = apiData('/public/website-content')
    .then(data => {
      if (!data || !data.sections || typeof data.sections !== 'object' || Array.isArray(data.sections)) {
        throw new Error('The server returned invalid website content.');
      }
      setContentFromApi(data)
      loadedAt = Date.now()
      setRemoteContentStatus('loaded')
    })
    .catch(error => {
      setRemoteContentStatus('error', error.message)
      throw error
    })
    .finally(() => { pendingLoad = null })
  return pendingLoad
}

export function useWebsiteContent() {
  useEffect(() => {
    refreshWebsiteContent().catch(() => {})
  }, [])
  return useSyncExternalStore(subscribeContent, getContent, () => defaultContent)
}

export function useWebsiteContentStatus() {
  return useSyncExternalStore(subscribeContent, getRemoteContentStatus, () => ({ status: 'loading', error: '' }))
}
