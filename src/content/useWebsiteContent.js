import { useSyncExternalStore } from 'react'
import { defaultContent } from './defaults'
import { getContent, subscribeContent } from './contentStore'

export function useWebsiteContent() {
  return useSyncExternalStore(subscribeContent, getContent, () => defaultContent)
}
