import { useState, useEffect } from 'react';
import { fetchVerseOfTheDay } from '../../api/verseApi';

function AnimatedVerse({ text }) {
  const [length, setLength] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() =>
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  );

  useEffect(() => {
    const preference = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!preference) return;
    const update = event => setReducedMotion(event.matches);
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    const complete = length === text.length;
    const empty = length === 0;
    const delay = !deleting && complete ? 3500 : deleting && empty ? 700 : deleting ? 25 : 60;
    const timer = window.setTimeout(() => {
      if (!deleting && complete) setDeleting(true);
      else if (deleting && empty) setDeleting(false);
      else setLength(value => value + (deleting ? -1 : 1));
    }, delay);
    return () => window.clearTimeout(timer);
  }, [length, deleting, reducedMotion, text]);

  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="grid">
        <span className="invisible col-start-1 row-start-1">{text}<span>|</span></span>
        <span className="col-start-1 row-start-1">
          {reducedMotion ? text : text.slice(0, length)}<span className="hero-typewriter-cursor">|</span>
        </span>
      </span>
    </>
  );
}

export default function DailyVerseSection({ content }) {
  const [currentVerse, setCurrentVerse] = useState({
    text: content.verse.verseText,
    reference: content.verse.reference
  });

  useEffect(() => {
    const getVerse = async () => {
      const verse = await fetchVerseOfTheDay();
      setCurrentVerse(verse);
    };
    if (content.verse.useDailyVerse) getVerse();
  }, [content.verse.useDailyVerse]);

  return (
    <section className="relative isolate overflow-hidden bg-church-blue py-20 md:py-28">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <svg viewBox="0 0 1000 560" fill="none" focusable="false" className="h-full min-h-80 w-full min-w-[48rem] max-w-6xl text-church-beige opacity-15">
          {/* Open covers and layered page edges. */}
          <path d="M500 120C365 40 180 58 55 105L35 440c165-55 310-35 465 40 155-75 300-95 465-40l-20-335C820 58 635 40 500 120Z" fill="currentColor" />
          <path d="M500 115C370 32 200 45 80 85L65 410c145-42 300-20 435 55 135-75 290-97 435-55L920 85C800 45 630 32 500 115Z" fill="currentColor" stroke="#1e3a8a" strokeWidth="5" />
          <path d="M500 115v350M80 397c155-40 295-10 420 58 125-68 265-98 420-58" stroke="#1e3a8a" strokeWidth="4" />
          {/* Printed lines follow the curve of each open page. */}
          {[145, 178, 211, 244, 277, 310, 343].map(y => (
            <g key={y} stroke="#1e3a8a" strokeWidth="5" opacity="0.55">
              <path d={`M125 ${y}Q295 ${y - 35} 455 ${y + 42}`} />
              <path d={`M545 ${y + 42}Q705 ${y - 35} 875 ${y}`} />
            </g>
          ))}
          <path d="M500 119v362l23-16 23 8-15-342" fill="#fbbf24" opacity="0.7" />
        </svg>
      </div>
      <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h3 className="text-2xl font-bold font-subtitle text-church-text-light mb-6"> {content.verse.heading} </h3>
        <blockquote className="text-lg md:text-xl text-church-text-light italic font-quote mb-4">
          <AnimatedVerse
            key={content.verse.useDailyVerse ? currentVerse.text : content.verse.verseText}
            text={`"${content.verse.useDailyVerse ? currentVerse.text : content.verse.verseText}"`}
          />
        </blockquote>
        <cite className="text-church-gold font-semibold font-button">{content.verse.useDailyVerse ? currentVerse.reference : content.verse.reference}</cite>
      </div>
    </section>
  );
}
