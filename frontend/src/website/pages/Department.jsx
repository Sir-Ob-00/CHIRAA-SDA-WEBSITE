import Youth from './Youth'
import Ministry from './Ministry'
import { useParams } from 'react-router-dom'
import MinistryPage from '../components/MinistryPage'
import NotFound from './NotFound'

export default function Department() {
  const { department } = useParams()
  // Existing nested Youth/Women menu links use their parent ministry content.
  const contentId = department === 'pathfinder' ? 'youth' : department
  if (contentId === 'youth') return <Youth />
  if (['women', 'men', 'children', 'sabbath-school'].includes(contentId)) return <Ministry key={contentId} contentId={contentId} />
  return ['youth', 'women', 'men', 'children', 'music', 'sabbath-school'].includes(contentId)
    ? <MinistryPage contentId={contentId} /> : <NotFound />
}
