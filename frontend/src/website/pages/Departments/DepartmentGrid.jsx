import { PageCard } from '../../components/PublicPage'

export default function DepartmentGrid({ sections }) {
  return <div className="mx-auto grid max-w-7xl gap-7 px-5 py-16 sm:grid-cols-2 sm:px-8 lg:grid-cols-3">{sections.map((section, index) => <PageCard key={index} section={section} index={index} logo />)}</div>
}
