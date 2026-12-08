import { useWebsiteContent } from '../../content/useWebsiteContent'
import { PageHero, PageCard } from '../components/PublicPage'
export default function Departments() {
  const content = useWebsiteContent().departments
  return <div className="bg-church-beige-light"><PageHero content={content} eyebrow="Our ministries" /><div className="mx-auto grid max-w-7xl gap-7 px-5 py-16 sm:grid-cols-2 sm:px-8 lg:grid-cols-3">{content.sections.map((section, index) => <PageCard key={index} section={section} index={index} />)}</div></div>
}
