import { PageCard } from '../../components/PublicPage';
import { eventPath } from '../Events/eventDetails';

export default function MinistryEvents({ events, pattern }) {
  const matches = events.filter(event => pattern.test(event.title));
  return (
    <section className="bg-church-beige py-16" aria-label="Ministry events">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <h2 className="mb-8 font-title text-3xl text-church-blue sm:text-4xl">Events</h2>
        {matches.length ? <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {matches.map((event, index) => <PageCard key={index} index={index} section={{ ...event, linkLabel: 'View event', linkUrl: eventPath(event) }} />)}
        </div> : <p className="font-body text-church-text-dark/80">No ministry events have been listed yet. Contact the church for upcoming activities.</p>}
      </div>
    </section>
  );
}
