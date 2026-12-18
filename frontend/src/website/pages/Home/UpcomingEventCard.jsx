import { eventPath } from '../Events/eventDetails';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import EventSchedule from '../../components/EventSchedule';

export default function UpcomingEventCard({ event }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <article className={`upcoming-event-card relative h-96 overflow-hidden rounded-xl bg-church-beige shadow-lg ${expanded ? 'is-expanded' : ''}`}>
      {event.image ? <img src={event.image} alt={event.imageDescription} loading="lazy" className="h-full w-full object-cover" /> : <div aria-hidden="true" className="h-full w-full bg-gradient-to-br from-church-blue to-slate-700" />}
      <button
        type="button"
        className="event-details-toggle absolute inset-0 z-10 focus-visible:outline-4 focus-visible:outline-offset-[-4px] focus-visible:outline-church-gold"
        aria-label={`${expanded ? 'Hide' : 'Show'} details for ${event.title}`}
        aria-expanded={expanded}
        onClick={() => setExpanded(value => !value)}
      />
      <div className="upcoming-event-overlay absolute inset-0 z-20 flex flex-col overflow-y-auto bg-church-blue/90 p-6 text-church-text-light">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 font-body text-sm">
          <span className="rounded-full bg-church-gold px-3 py-1 font-button font-semibold text-church-text-dark">{event.badge}</span>
        </div>
        <h3 className="mb-3 font-subtitle text-xl font-bold">{event.title}</h3>
        <EventSchedule event={event} className="mb-4 text-blue-50"/>
        <p className="mb-6 font-body leading-relaxed">{event.description}</p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-4 font-button text-sm font-semibold">
          <Link to={eventPath(event)} className="text-church-gold underline underline-offset-4 hover:text-church-gold-light">{event.buttonLabel}</Link>
        </div>
      </div>
    </article>
  );
}
