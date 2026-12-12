import ContentAvailability from '../components/ContentAvailability';
import ResourcesSection from './Departments/ResourcesSection'
import DepartmentGrid from './Departments/DepartmentGrid'
import { useWebsiteContent } from '../../content/useWebsiteContent'
import DepartmentsHero from './Departments/DepartmentsHero'
export default function Departments() {
  const content = useWebsiteContent().departments
  return <div className="bg-church-beige-light"><DepartmentsHero content={content} /><div id="departments" className="scroll-mt-24"><ContentAvailability section="departments" field="sections"><DepartmentGrid sections={content.sections} /></ContentAvailability></div><ContentAvailability section="departments" field="resources"><ResourcesSection items={content.resources} /></ContentAvailability></div>
}
