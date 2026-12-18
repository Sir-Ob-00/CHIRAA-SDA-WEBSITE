import { PageCard } from '../../components/PublicPage'

export default function DepartmentGrid({ sections, ministries={} }) {
  return <div className="mx-auto grid max-w-7xl gap-7 px-5 py-16 sm:grid-cols-2 sm:px-8 lg:grid-cols-3">{sections.map((section, index) => {
    const id=section.linkUrl?.split(/[?#]/)[0].replace(/\/$/,'').split('/').pop()
    const logo=ministries[id]?.logo
    return <PageCard key={index} section={logo?{...section,image:logo,imageAlt:`${section.title} logo`}:section} index={index} logo />
  })}</div>
}
