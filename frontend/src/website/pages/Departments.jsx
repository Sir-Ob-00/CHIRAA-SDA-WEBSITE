import ResourcesSection from './Departments/ResourcesSection'
import DepartmentGrid from './Departments/DepartmentGrid'
import { useWebsiteContent } from '../../content/useWebsiteContent'
import DepartmentsHero from './Departments/DepartmentsHero'
export default function Departments() {
  const content = useWebsiteContent().departments
  return <div className="bg-church-beige-light"><DepartmentsHero content={content} /><div id="departments" className="scroll-mt-24"><DepartmentGrid sections={content.sections} /></div><ResourcesSection items={content.resources} /></div>
}
