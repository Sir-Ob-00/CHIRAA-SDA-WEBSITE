import { useWebsiteContent } from '../../content/useWebsiteContent';
import HeroSection from './Home/HeroSection';
import EventTitlesSlider from './Home/EventTitlesSlider';
import PastorWelcomeSection from './Home/PastorWelcomeSection';
import UpcomingEventsSection from './Home/UpcomingEventsSection';
import FeaturedSermonSection from './Home/FeaturedSermonSection';
import DailyVerseSection from './Home/DailyVerseSection';
import MinistriesSection from './Home/MinistriesSection';
import GalleryPreviewSection from './Home/GalleryPreviewSection';
import WorshipSection from './Home/WorshipSection';
import GivingSection from './Home/GivingSection';

export default function Home() {
  const content = useWebsiteContent().home;

  return (
    <div className="min-h-screen">
      <HeroSection content={content.hero} />
      <EventTitlesSlider content={content} />
      <PastorWelcomeSection content={content} />
      <UpcomingEventsSection content={content} />
      <FeaturedSermonSection content={content} />
      <DailyVerseSection content={content} />
      <MinistriesSection content={content} />
      <GalleryPreviewSection content={content} />
      <WorshipSection content={content} />
      <GivingSection content={content} />
    </div>
  );
}
