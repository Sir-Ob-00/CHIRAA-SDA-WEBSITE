import { useState, useEffect } from 'react';
import { resolveStaticImage } from '../../../content/staticImages';
import { Link } from 'react-router-dom';

export default function HeroSection({ content }) {
  const welcomeText = content.title;
  const [typedWelcome, setTypedWelcome] = useState(welcomeText);
  const [isDeletingWelcome, setIsDeletingWelcome] = useState(false);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const atEnd = typedWelcome === welcomeText;
    const atStart = typedWelcome.length === 0;
    const delay = atEnd && !isDeletingWelcome ? 2200
      : atStart && isDeletingWelcome ? 500
      : isDeletingWelcome ? 55 : 110;

    const timer = window.setTimeout(() => {
      if (atEnd && !isDeletingWelcome) setIsDeletingWelcome(true);
      else if (atStart && isDeletingWelcome) setIsDeletingWelcome(false);
      else setTypedWelcome(welcomeText.slice(0, typedWelcome.length + (isDeletingWelcome ? -1 : 1)));
    }, delay);

    return () => window.clearTimeout(timer);
  }, [typedWelcome, isDeletingWelcome, welcomeText]);

  return (
    <section className="relative isolate overflow-hidden bg-gradient-to-br from-church-beige-light to-church-beige min-h-screen flex items-center">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 lg:hidden">
        <img
          src={resolveStaticImage(content.image)}
          alt=""
          fetchPriority="high"
          className="h-full w-full object-cover opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-church-beige-light/40 via-church-beige-light/20 to-church-beige/70" />
      </div>
      <div className="hero-globe" aria-hidden="true">
        <svg viewBox="0 0 600 600" fill="none" focusable="false">
          <circle cx="300" cy="300" r="280" />
          <g className="hero-globe-meridians">
            <ellipse cx="300" cy="300" rx="210" ry="280" />
            <ellipse cx="300" cy="300" rx="110" ry="280" />
            <path d="M300 20v560" />
          </g>
          <ellipse cx="300" cy="300" rx="280" ry="85" />
          <path d="M58 160c120 70 364 70 484 0M58 440c120-70 364-70 484 0M20 300h560" />
        </svg>
      </div>
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="text-center lg:text-left">
            <div className="flex items-center justify-center lg:justify-start space-x-4 mb-6">
              <div>
                <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold font-serif text-church-text-dark leading-tight">
                  <span className="sr-only">{welcomeText}</span>
                  <span className="hero-typewriter" aria-hidden="true">
                    <span className="hero-typewriter-size">{welcomeText}</span>
                    <span className="hero-typewriter-text">{typedWelcome}<span className="hero-typewriter-cursor">|</span></span>
                  </span>
                </h1>
                <p className="text-xl font-sans text-church-text-dark opacity-80 mt-2">
                  {content.subtitle}
                </p>
              </div>
            </div>
            
            <p className="text-lg font-sans text-church-text-dark opacity-90 mb-8 max-w-2xl">
              {content.description}
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
              <Link 
                to={content.primaryUrl} 
                className="bg-church-blue hover:bg-church-blue-dark text-church-text-light px-8 py-3 rounded-lg font-sans font-semibold transition-colors duration-200 shadow-lg hover:shadow-xl"
              >
                {content.primaryLabel}
              </Link>
              <Link 
                to={content.secondaryUrl} 
                className="bg-church-gold hover:bg-church-gold-light text-church-text-dark px-8 py-3 rounded-lg font-sans font-semibold transition-colors duration-200 shadow-lg hover:shadow-xl"
              >
                {content.secondaryLabel}
              </Link>
            </div>
          </div>
          
          <div className="hidden lg:block">
            <div className="relative">
              <img 
                src={resolveStaticImage(content.image)} 
                alt={content.imageAlt} 
                className="rounded-lg shadow-2xl w-full h-96 object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent rounded-lg"></div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
