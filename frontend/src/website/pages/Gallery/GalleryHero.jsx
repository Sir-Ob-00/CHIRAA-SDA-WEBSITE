import { ArrowDown } from 'lucide-react';

export default function GalleryHero({ content }) {
  const photographs = content.sections.filter(section => section.image).slice(0, 3);

  return (
    <header className="relative overflow-hidden bg-church-beige text-church-blue">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(#b4a181 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
      <div className="relative mx-auto max-w-7xl px-5 py-6 sm:px-8 sm:py-8">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="font-title text-4xl leading-tight sm:text-5xl lg:text-6xl">{content.title}</h1>
          <p className="mx-auto mt-3 max-w-2xl whitespace-pre-line font-body text-base leading-7 text-church-text-dark/75">{content.intro}</p>
        </div>
        {photographs.length > 0 && (
          <div className="mx-auto mt-5 grid max-w-4xl grid-cols-3 items-center gap-3 px-2 py-4 sm:gap-7 sm:px-6 sm:py-5">
            {photographs.map((photo, index) => (
              <figure key={index} className={`rounded-sm bg-white p-2 pb-4 shadow-xl sm:p-3 sm:pb-6 ${index === 0 ? '-rotate-6' : index === 2 ? 'rotate-6' : 'relative z-10 -translate-y-3 scale-110'}`}>
                <img src={photo.image} alt={photo.imageAlt || photo.title} fetchPriority={index === 1 ? 'high' : 'auto'} className="aspect-[4/3] max-h-[30svh] w-full object-cover" />
                <figcaption className="mt-3 truncate text-center font-quote text-xs italic sm:text-lg">{photo.title}</figcaption>
              </figure>
            ))}
          </div>
        )}
        <div className="mt-4 text-center">
          <a href="#gallery-photos" className="inline-flex items-center gap-3 font-button text-sm font-semibold underline underline-offset-8 hover:text-church-blue-light">Explore the gallery<ArrowDown size={18} aria-hidden="true" /></a>
        </div>
      </div>
    </header>
  );
}
