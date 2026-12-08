import { useParams } from 'react-router-dom'
import MinistryPage from '../components/MinistryPage'
import NotFound from './NotFound'

export default function Department() {
  const { department } = useParams()
  // Existing nested Youth/Women menu links use their parent ministry content.
  const contentId = department === 'pathfinder' ? 'youth' : department
  return ['youth', 'women', 'men', 'children', 'music'].includes(contentId)
    ? <MinistryPage contentId={contentId} /> : <NotFound />
}
