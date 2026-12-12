import ContentAvailability from '../components/ContentAvailability';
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
      <ContentAvailability section="home" field="hero"><HeroSection content={content.hero} /></ContentAvailability>
      <ContentAvailability section="home" field="upcomingEvents"><EventTitlesSlider content={content} /></ContentAvailability>
      <ContentAvailability section="home" field="pastorWelcome"><PastorWelcomeSection content={content} /></ContentAvailability>
      <ContentAvailability section="home" field="upcomingEvents"><UpcomingEventsSection content={content} /></ContentAvailability>
      <ContentAvailability section="home" field="featuredSermon"><FeaturedSermonSection content={content} /></ContentAvailability>
      <ContentAvailability section="home" field="verse"><DailyVerseSection content={content} /></ContentAvailability>
      <ContentAvailability section="home" field="ministries"><MinistriesSection content={content} /></ContentAvailability>
      <ContentAvailability section="home" field="gallery"><GalleryPreviewSection content={content} /></ContentAvailability>
      <ContentAvailability section="home" field="worship"><WorshipSection content={content} /></ContentAvailability>
      <ContentAvailability section="home" field="giving"><GivingSection content={content} /></ContentAvailability>
    </div>
  );
}
