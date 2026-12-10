import { Link, useLocation } from 'react-router-dom';
import { useWebsiteContent } from '../../content/useWebsiteContent';
import { ContentLink } from '../components/PublicPage';
import { allEvents, eventPath } from './Events/eventDetails';
import EventMedia from './Events/EventMedia';
import NotFound from './NotFound';

export default function Event() {
  const content = useWebsiteContent();
  const { pathname } = useLocation();
  const event = allEvents(content).find(row => eventPath(row) === pathname.replace(/\/$/, ''));
  if (!event) return <NotFound />;

  return (
    <article className="bg-church-beige-light">
      <header className="bg-church-blue px-5 py-14 text-white sm:px-8">
        <div className="mx-auto max-w-6xl">
          <Link to="/events" className="font-button text-sm text-church-gold hover:underline">Back to all events</Link>
          <h1 className="mt-6 font-title text-4xl sm:text-5xl">{event.title}</h1>
          {(event.date || event.time) && <p className="mt-5 font-body">{[event.date, event.time].filter(Boolean).join(' · ')}</p>}
        </div>
      </header>
      <div className="mx-auto max-w-6xl space-y-10 px-5 py-14 sm:px-8">
        <p className="whitespace-pre-line font-body text-lg leading-8 text-church-text-dark">{event.description}</p>
        <EventMedia event={event} />
        {event.linkUrl && event.linkUrl !== '/events' && !event.linkUrl.startsWith('/events/') && !/\.(mp4|webm)(?:[?#]|$)/i.test(event.linkUrl) && (
          <ContentLink to={event.linkUrl} className="inline-flex rounded-lg bg-church-blue px-6 py-3 font-button font-semibold text-white">{event.linkLabel || 'Get in touch'}</ContentLink>
        )}
      </div>
    </article>
  );
}
