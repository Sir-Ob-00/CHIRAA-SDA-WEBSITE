import AboutSection from './About/AboutSection'
import OurStorySection from './About/OurStorySection'
import LocalChurchesSection from './About/LocalChurchesSection'
import ResourcesSection from './Departments/ResourcesSection'
import { useWebsiteContent } from '../../content/useWebsiteContent'
import { PageHero } from '../components/PublicPage'
export default function About() {
  const content = useWebsiteContent().about
  return (
    <div className="bg-church-beige-light">
      <div className="about-hero-stripes"><PageHero showBreadcrumb={false} content={content} eyebrow="About our church" /></div>
      <div className="mx-auto max-w-7xl space-y-16 px-5 py-16 sm:px-8 sm:py-24">
        <OurStorySection story={content.story} />
        <LocalChurchesSection churches={content.localChurches} />
        <section aria-labelledby="general-heading" className="space-y-16">
          <h2 id="general-heading" className="font-title text-3xl text-church-blue sm:text-4xl">{content.generalHeading}</h2>
          {content.sections.map((section, index) => <AboutSection key={index} section={section} index={index} />)}
        </section>
      </div>
      <ResourcesSection items={content.resources} />
    </div>
  )
}
