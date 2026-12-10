import { ArrowDownRight } from 'lucide-react';

export default function SermonsHero({ content }) {
  return (
    <header className="overflow-hidden bg-church-beige-light text-church-blue">
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">

        <div className="grid items-center gap-12 py-12 sm:py-16 lg:grid-cols-[1.2fr_1fr] lg:gap-20">
          <div>
            <p className="mb-8 flex items-center gap-3 font-button text-xs font-semibold uppercase tracking-[0.25em]">
              <span className="h-px w-12 bg-church-blue" aria-hidden="true" />The sermon collection
            </p>
            <h1 className="max-w-2xl font-title text-5xl leading-tight sm:text-6xl lg:text-7xl">{content.title}</h1>
            <p className="mt-7 max-w-xl whitespace-pre-line font-body text-lg leading-8 text-church-text-dark/75">{content.intro}</p>
            <a href="#sermon-list" className="mt-9 inline-flex items-center gap-5 font-button font-semibold underline decoration-church-gold decoration-2 underline-offset-8 hover:text-church-blue-light">
              Explore the messages<span className="flex h-12 w-12 items-center justify-center rounded-full bg-church-blue text-white"><ArrowDownRight size={24} aria-hidden="true" /></span>
            </a>
          </div>
          <div className="relative mx-auto w-full max-w-md pb-8 pl-5 sm:pl-8">
            <div aria-hidden="true" className="absolute inset-x-0 bottom-0 top-8 rounded-t-full rounded-b-2xl bg-church-beige" />
            <div className="relative aspect-square overflow-hidden rounded-full border-[10px] border-church-beige-light shadow-xl">
              <img src={content.image} alt={content.imageAlt || content.title} fetchPriority="high" className="h-full w-full object-cover" />
            </div>

          </div>
        </div>

      </div>
    </header>
  );
}
