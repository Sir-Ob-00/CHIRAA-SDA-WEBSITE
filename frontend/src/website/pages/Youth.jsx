import ContentAvailability from '../components/ContentAvailability';
import { useWebsiteContent } from '../../content/useWebsiteContent';
import YouthHero from './Youth/YouthHero';
import YouthIdentitySection from './Youth/YouthIdentitySection';
import YouthGallerySection from './Youth/YouthGallerySection';
import YouthEventsSection from './Youth/YouthEventsSection';
import YouthClubsSection from './Youth/YouthClubsSection';

export default function Youth() {
  const content = useWebsiteContent();
  return (
    <div className="bg-church-beige-light">
      <ContentAvailability section="youth" field="heroSlides"><YouthHero content={content.youth} /></ContentAvailability>
      <div className="mx-auto grid max-w-7xl items-start gap-12 px-5 py-16 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16">
        <aside className="lg:sticky lg:top-24">
          <img src={content.youth.leader.image} alt="District Youth Leader placeholder portrait" className="mx-auto max-h-[50svh] w-full max-w-sm rounded-2xl bg-church-beige object-contain" />
          <p className="mt-5 text-center font-subtitle text-xl font-semibold text-church-blue">{content.youth.leader.title}</p>
          <p className="mt-2 text-center font-body text-church-text-dark">{content.youth.leader.name}</p>
        </aside>
        <div className="min-w-0">
          <ContentAvailability section="youth" field="sections"><YouthIdentitySection sections={content.youth.sections} /></ContentAvailability>
          <ContentAvailability section="youth" field="gallery"><YouthGallerySection photos={content.youth.gallery} /></ContentAvailability>
        </div>
      </div>
      <YouthEventsSection content={content} />
      <ContentAvailability section="youth" field="clubs"><YouthClubsSection clubs={content.youth.clubs} /></ContentAvailability>
    </div>
  );
}
