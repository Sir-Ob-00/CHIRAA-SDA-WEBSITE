import { useLocation } from 'react-router-dom'
import { useWebsiteContent } from '../../content/useWebsiteContent'
import { findCustomPage } from '../../content/pageSchema'
import { ManagedPageView } from '../components/ManagedPage'
import NotFound from './NotFound'

export default function CustomPage() {
  const { pathname } = useLocation()
  const { customPages } = useWebsiteContent()
  const page = findCustomPage(customPages, pathname)
  return page ? <ManagedPageView content={page} /> : <NotFound />
}
