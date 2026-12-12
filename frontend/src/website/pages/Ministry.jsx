import ContentAvailability from '../components/ContentAvailability';
import ManagedMissionSection from './Departments/ManagedMissionSection';
import { useWebsiteContent } from '../../content/useWebsiteContent';
import YouthHero from './Youth/YouthHero';
import { ministryLayouts } from './Departments/ministryLayouts';
import MinistryGallery from './Departments/MinistryGallery';
import MinistryEvents from './Departments/MinistryEvents';
import ResourcesSection from './Departments/ResourcesSection';

export default function Ministry({ contentId }) {
  const website = useWebsiteContent();
  const content = website[contentId];
  const layout = ministryLayouts[contentId];
  return (
    <div className="bg-church-beige-light">
      <ContentAvailability section={contentId} field="heroSlides"><YouthHero content={content} slides={content.heroSlides} logo={content.logo} /></ContentAvailability>
      <div className="mx-auto grid max-w-7xl items-start gap-12 px-5 py-16 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16">
        <aside className="lg:sticky lg:top-24">
          <img src={content.leader.image} alt={`${layout.leader} placeholder portrait`} className="mx-auto max-h-[50svh] w-full max-w-sm rounded-2xl bg-church-beige object-contain" />
          <p className="mt-5 text-center font-subtitle text-xl font-semibold text-church-blue">{content.leader.title}</p>
          <p className="mt-2 text-center font-body text-church-text-dark">{content.leader.name}</p>
        </aside>
        <div className="min-w-0">
          <ContentAvailability section={contentId} field="sections"><ManagedMissionSection content={content} contentId={contentId} /></ContentAvailability>
          <ContentAvailability section={contentId} field="gallery"><MinistryGallery photos={content.gallery} /></ContentAvailability>
        </div>
      </div>
      <MinistryEvents events={website.events.sections} pattern={layout.eventPattern} />
      <ContentAvailability section={contentId} field="resources"><ResourcesSection title={contentId === 'sabbath-school' ? 'Sabbath School Resources' : 'Resources'} items={content.resources} /></ContentAvailability>
    </div>
  );
}
