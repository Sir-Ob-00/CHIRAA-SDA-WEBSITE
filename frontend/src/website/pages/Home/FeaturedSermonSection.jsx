import { useEffect, useState } from 'react';
import { useWebsiteContent } from '../../../content/useWebsiteContent';
import FeaturedSermonCard from './FeaturedSermonCard';

export default function FeaturedSermonSection({ content }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const { sermons } = useWebsiteContent();
  const featured = content.featuredSermon;
  const additional = (sermons.sections || []).filter(row =>
    row.title.toLowerCase().replace(/[^a-z0-9]/g, '') !== featured.sermonTitle.toLowerCase().replace(/[^a-z0-9]/g, '')
  ).slice(0, 2).map(row => ({
    ...featured,
    sermonTitle: row.title,
    description: row.description,
    speaker: row.speaker || '',
    date: row.date || '',
    duration: row.duration || '',
    link: row.linkUrl || '/sermons',
    buttonLabel: row.linkLabel || featured.buttonLabel,
  }));
  const slides = [featured, ...additional];

  useEffect(() => {
    if (paused || slides.length < 2 || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => setActive(value => (value + 1) % slides.length), 6000);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  return (
    <section className="py-16 bg-church-beige">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold font-title text-church-text-dark mb-4"> {content.featuredSermon.heading} </h2>
          <p className="text-lg font-body text-church-text-dark opacity-80"> {content.featuredSermon.intro} </p>
        </div>
        <div className="overflow-hidden" role="region" aria-roledescription="carousel" aria-label="Featured sermons"
          onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
          onFocusCapture={() => setPaused(true)}
          onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false); }}>
          <div className="flex items-start transition-transform duration-700 ease-in-out motion-reduce:transition-none" style={{ transform: `translateX(-${active * 100}%)` }}>
            {slides.map((sermon, index) => (
              <div key={index} className="w-full shrink-0 p-1" inert={index !== active} aria-hidden={index !== active}>
                <FeaturedSermonCard sermon={sermon} />
              </div>
            ))}
          </div>
          <div className="mt-8 flex items-center justify-center gap-4">
            {slides.map((sermon, index) => <button type="button" key={index} aria-label={`Show sermon ${index + 1}: ${sermon.sermonTitle}`} aria-current={active === index ? 'true' : undefined} onClick={() => setActive(index)} className={`h-3 w-3 rounded-full ${active === index ? 'bg-church-blue' : 'bg-church-blue/25'}`} />)}
          </div>
        </div>
      </div>
    </section>
  );
}
