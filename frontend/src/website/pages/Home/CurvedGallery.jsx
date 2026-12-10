import { useEffect, useState } from 'react';

export default function CurvedGallery({ images }) {
  const [position, setPosition] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!media) return;
    setReducedMotion(media.matches);
    const update = event => setReducedMotion(event.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (paused || reducedMotion || images.length < 2) return;
    let frame;
    let previousTime;
    const move = time => {
      if (previousTime !== undefined) {
        const elapsed = Math.min(time - previousTime, 64);
        setPosition(value => (value + elapsed / 12000) % images.length);
      }
      previousTime = time;
      frame = window.requestAnimationFrame(move);
    };
    frame = window.requestAnimationFrame(move);
    return () => window.cancelAnimationFrame(frame);
  }, [paused, reducedMotion, images.length]);

  if (!images.length) return null;

  return (
    <div role="region" aria-roledescription="carousel" aria-label="Church gallery preview"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false); }}>
      <div className="curved-gallery-stage">
        {images.map((image, index) => {
          const count = images.length;
          const offset = ((index - position % count + count + count / 2) % count) - count / 2;
          const visible = Math.abs(offset) <= 2.5;
          const opacity = Math.min(1, Math.max(0, count / 2 - Math.abs(offset)) * 3);
          return (
            <figure key={index} className="curved-gallery-image group" tabIndex={visible ? 0 : -1}
              aria-hidden={!visible}
              style={{ '--offset': offset, '--distance': Math.abs(offset), opacity: visible ? opacity : 0, zIndex: Math.round(Math.abs(offset)) + 1 }}>
              <img src={image.src} alt={image.alt} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none" />
              <figcaption className="absolute inset-0 flex items-center justify-center bg-black/40 p-6 text-center font-subtitle text-lg font-semibold text-church-gold opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus:opacity-100">
                {image.alt}
              </figcaption>
            </figure>
          );
        })}
      </div>
      <div className="mb-10 flex items-center justify-center gap-4">
        <button type="button" onClick={() => setPosition(value => value - 1 + images.length)} className="rounded-full border border-church-blue/30 px-5 py-3 text-church-blue hover:bg-church-beige" aria-label="Previous gallery image">←</button>
        <button type="button" onClick={() => setPaused(value => !value)} className="rounded-full border border-church-blue/30 px-5 py-3 font-button text-sm text-church-blue" aria-label={paused ? 'Play gallery slideshow' : 'Pause gallery slideshow'}>{paused ? 'Play' : 'Pause'}</button>
        <button type="button" onClick={() => setPosition(value => value + 1)} className="rounded-full border border-church-blue/30 px-5 py-3 text-church-blue hover:bg-church-beige" aria-label="Next gallery image">→</button>
      </div>
    </div>
  );
}
