import ContentAvailability from '../components/ContentAvailability';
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
        <ContentAvailability section="about" field="story"><OurStorySection story={content.story} /></ContentAvailability>
        <ContentAvailability section="about" field="localChurches"><LocalChurchesSection churches={content.localChurches} /></ContentAvailability>
        <section aria-labelledby="general-heading" className="space-y-16">
          <h2 id="general-heading" className="font-title text-3xl text-church-blue sm:text-4xl">{content.generalHeading}</h2>
          {content.sections.map((section, index) => <AboutSection key={index} section={section} index={index} />)}
        </section>
      </div>
      <ContentAvailability section="about" field="resources"><ResourcesSection items={content.resources} /></ContentAvailability>
    </div>
  )
}
