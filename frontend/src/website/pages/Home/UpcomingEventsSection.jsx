import UpcomingEventCard from './UpcomingEventCard';
import { Link } from 'react-router-dom';
import { useState } from 'react';

export default function UpcomingEventsSection({ content, events }) {
  const [active, setActive] = useState(0);
  const eventKeys = events || ['campMeeting', 'pathfinderHomecoming', 'sabbathWorship'].map(key=>content.upcomingEvents[key]);
  return (
    <section className="py-16 bg-church-beige-light">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold font-title text-church-text-dark mb-4"> {content.upcomingEvents.heading} </h2>
          <p className="text-lg font-body text-church-text-dark opacity-80 max-w-2xl mx-auto"> {content.upcomingEvents.intro} </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-8">
          {eventKeys.map((key, index) => (
            <div key={key.title} className={index === active ? 'block' : 'hidden md:block'}>
              <UpcomingEventCard event={key} />
            </div>
          ))}
        </div>
        <div className="mb-8 flex items-center justify-between gap-4 md:hidden">
          <button type="button" onClick={() => setActive(value => (value - 1 + eventKeys.length) % eventKeys.length)} className="rounded-lg border border-church-blue px-4 py-2 font-button text-church-blue hover:bg-church-beige">
            Previous
          </button>
          <span role="status" className="font-body text-sm text-church-text-dark">{active + 1} / {eventKeys.length}</span>
          <button type="button" onClick={() => setActive(value => (value + 1) % eventKeys.length)} className="rounded-lg border border-church-blue px-4 py-2 font-button text-church-blue hover:bg-church-beige">
            Next
          </button>
        </div>
        <div className="text-center">
          <Link 
            to={content.upcomingEvents.allEventsUrl} 
            className="inline-flex items-center bg-church-blue hover:bg-church-gold text-church-text-light hover:text-church-text-dark px-8 py-3 rounded-lg font-semibold font-button transition-all duration-300 transform hover:scale-105"
          > {content.upcomingEvents.allEventsLabel} <svg className="ml-2 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </Link>
        </div>
      </div>
    </section>
  );
}
