import { ArrowDownRight, HeartHandshake, Music, Users } from 'lucide-react';

export default function DepartmentsHero({ content }) {
  return (
    <header className="overflow-hidden bg-church-beige-light text-church-blue">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-2 lg:gap-16">
        <div>
          <p className="mb-5 font-button text-xs font-semibold uppercase tracking-[0.25em]">Department overview</p>
          <h1 className="font-title text-4xl leading-tight sm:text-5xl lg:text-6xl">{content.title}</h1>
          <p className="mt-6 max-w-xl whitespace-pre-line font-body text-lg leading-8 text-church-text-dark/75">{content.intro}</p>
          <a href="#departments" className="mt-8 inline-flex items-center gap-3 rounded-lg bg-church-blue px-6 py-3 font-button font-semibold text-white hover:bg-church-blue-dark">Explore our ministries<ArrowDownRight size={20} aria-hidden="true" /></a>
        </div>
        <div className="relative rounded-3xl bg-church-blue p-5 sm:p-8">
          <div aria-hidden="true" className="absolute -right-5 -top-5 h-24 w-24 rounded-full bg-church-gold" />
          {content.image && <img src={content.image} alt={content.imageAlt || ''} fetchPriority="high" className="relative aspect-[16/10] w-full rounded-2xl object-cover" />}
          <div className="relative mt-6 grid grid-cols-3 gap-3 text-center text-white">
            <div className="rounded-xl bg-white/10 px-2 py-5"><Users size={26} aria-hidden="true" className="mx-auto mb-3 text-church-gold" /><p className="font-button text-sm">Connect</p></div>
            <div className="rounded-xl bg-white/10 px-2 py-5"><HeartHandshake size={26} aria-hidden="true" className="mx-auto mb-3 text-church-gold" /><p className="font-button text-sm">Serve</p></div>
            <div className="rounded-xl bg-white/10 px-2 py-5"><Music size={26} aria-hidden="true" className="mx-auto mb-3 text-church-gold" /><p className="font-button text-sm">Worship</p></div>
          </div>
        </div>
      </div>
    </header>
  );
}
