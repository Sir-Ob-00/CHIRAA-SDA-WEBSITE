import { Link } from 'react-router-dom'
import { useWebsiteContent } from '../../content/useWebsiteContent'
import { PageHero, PageCard } from './PublicPage'
export default function MinistryPage({ contentId, Hero = PageHero }) {
  const content = useWebsiteContent()[contentId]
  return <div className="bg-church-beige-light"><Hero content={content} eyebrow="Ministry life" /><div className="mx-auto max-w-7xl px-5 py-14 sm:px-8"><Link to="/departments" className="mb-8 inline-block font-semibold text-church-blue hover:underline">Back to all departments</Link><div className="grid gap-7 sm:grid-cols-2">{content.sections.map((section, index) => <PageCard key={index} section={section} index={index} />)}</div></div></div>
}
