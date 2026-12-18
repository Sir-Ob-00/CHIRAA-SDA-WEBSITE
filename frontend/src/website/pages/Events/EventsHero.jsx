import { ArrowDown, CalendarDays } from 'lucide-react';
import EventSchedule from '../../components/EventSchedule';

export default function EventsHero({ content, eyebrow }) {
  return (
    <header className="relative isolate overflow-hidden bg-church-blue text-church-text-light">
      {content.image && <img src={content.image} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" fetchPriority="high" />}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-church-blue via-church-blue/90 to-church-blue/50" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 top-16 h-96 w-96 rounded-full border border-church-gold/30" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-8 top-32 h-64 w-64 rounded-full border border-white/15" />
      <div className="relative mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-16">

        <div className="max-w-3xl border-l-4 border-church-gold pl-6 sm:pl-10">
          <p className="mb-6 inline-flex items-center gap-3 font-button text-xs font-semibold uppercase tracking-widest text-church-gold">
            <CalendarDays size={20} aria-hidden="true" />{eyebrow}
          </p>
          <h1 className="font-title text-4xl leading-tight sm:text-5xl lg:text-6xl">{content.title}</h1>
          <EventSchedule event={content} className="mt-5 text-blue-50"/>
          <p className="mt-6 max-w-2xl whitespace-pre-line font-body text-base leading-8 text-blue-50 sm:text-lg">{content.intro}</p>
          <a href="#event-list" className="mt-8 inline-flex items-center gap-3 rounded-lg bg-church-gold px-6 py-3 font-button font-semibold text-church-text-dark transition-colors hover:bg-church-gold-light">
            Explore events<ArrowDown size={18} aria-hidden="true" />
          </a>
        </div>
        <p className="mt-12 font-button text-xs uppercase tracking-widest text-blue-100">Worship Â· Fellowship Â· Community</p>
      </div>
      <div className="h-2 bg-gradient-to-r from-church-gold via-church-gold/50 to-transparent" />
    </header>
  );
}
