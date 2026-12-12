import { resolveStaticImage } from '../../../content/staticImages';
import { useEffect, useState } from 'react';
import { Pause, Play } from 'lucide-react';

const youthSlides = [
  { src: '/images/Youth group-1.jpg', alt: 'Four youth ministry members in uniform' },
  { src: '/images/Youth group-2.jpg', alt: 'Youth ministry members gathered together in uniform' },
  { src: '/images/Chiraa Youth.jpg', alt: 'Five youth ministry members wearing Pathfinder uniforms' },
];

export default function YouthHero({ content, slides = content.heroSlides || youthSlides, logo = content.logo || '/images/ministries/AY_Logo.png' }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (paused || media?.matches) return;
    const timer = window.setInterval(() => setActive(value => (value + 1) % slides.length), 6000);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  return (
    <header className="bg-church-blue text-white">
      <div role="region" aria-roledescription="carousel" aria-label={`${content.title} photographs`} className="relative overflow-hidden">
        <div className="grid">
          {slides.map((slide, index) => (
            <div key={slide.src} aria-hidden={index !== active} className={`col-start-1 row-start-1 transition-opacity duration-1000 motion-reduce:transition-none ${index === active ? 'opacity-100' : 'opacity-0'}`}>
              <img src={resolveStaticImage(slide.src)} alt={slide.alt} fetchPriority={index === 0 ? 'high' : 'auto'} className="aspect-[4/3] max-h-[70svh] w-full object-cover object-top sm:aspect-[16/9] lg:aspect-[2/1]" />
            </div>
          ))}
        </div>
        <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-3 bg-gradient-to-t from-black/70 to-transparent pb-5 pt-12">
          {slides.map((slide, index) => <button key={slide.src} type="button" aria-label={`Show ${content.title} photo ${index + 1}`} aria-current={active === index ? 'true' : undefined} onClick={() => setActive(index)} className="flex h-10 w-10 items-center justify-center"><span className={`h-3 w-3 rounded-full ${active === index ? 'bg-church-gold' : 'bg-white/60'}`} /></button>)}
          <button type="button" aria-label={paused ? 'Play slideshow' : 'Pause slideshow'} onClick={() => setPaused(value => !value)} className="rounded-full bg-black/30 p-3 text-white hover:bg-black/50">{paused ? <Play size={18} aria-hidden="true" /> : <Pause size={18} aria-hidden="true" />}</button>
        </div>
      </div>
      <div className="mx-auto flex max-w-7xl items-start gap-5 px-5 py-8 sm:px-8 sm:py-10">
        <img src={resolveStaticImage(logo)} alt={`${content.title} logo`} className="h-16 w-16 shrink-0 rounded-xl bg-white p-2 object-contain sm:h-20 sm:w-20" />
        <div>
          <h1 className="font-title text-3xl sm:text-5xl">{content.title}</h1>
          <p className="mt-4 max-w-3xl font-body leading-7 text-blue-50">{content.intro}</p>
        </div>
      </div>
    </header>
  );
}
