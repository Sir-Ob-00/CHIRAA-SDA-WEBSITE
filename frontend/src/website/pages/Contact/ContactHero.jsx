import { ArrowDownRight, MapPin } from 'lucide-react';

export default function ContactHero({ content }) {
  return (
    <header className="bg-church-beige text-church-blue">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[1.3fr_1fr] lg:items-center lg:gap-16">
        <div>
          <p className="mb-5 font-button text-xs font-semibold uppercase tracking-[0.25em]">Contact & visit</p>
          <h1 className="max-w-2xl font-title text-4xl leading-tight sm:text-5xl lg:text-6xl">{content.title}</h1>
          <p className="mt-6 max-w-xl whitespace-pre-line font-body text-lg leading-8 text-church-text-dark/80">{content.intro}</p>
        </div>
        <div className="relative overflow-hidden rounded-2xl bg-church-blue p-8 text-white sm:p-10">
          <MapPin size={100} aria-hidden="true" className="absolute -right-4 -top-3 text-white/10" />
          <MapPin size={30} aria-hidden="true" className="mb-5 text-church-gold" />
          <h2 className="font-title text-3xl">Eleven churches.<br />One district family.</h2>
          <p className="mt-4 font-body text-blue-100">Central · Newtown · Maranatha<br />Chiraa District, Ghana</p>
          <a href="#district-churches" className="mt-7 inline-flex items-center gap-3 font-button font-semibold text-church-gold hover:underline">Find your church<ArrowDownRight size={20} aria-hidden="true" /></a>
        </div>
      </div>
    </header>
  );
}
