import { PageCard } from '../../components/PublicPage';
import { eventPath } from '../Events/eventDetails';

export default function YouthEventsSection({ content }) {
  const event = content.home.upcomingEvents.pathfinderHomecoming;
  const events = [
    { ...event, imageAlt: event.imageDescription, linkLabel: 'View event', linkUrl: eventPath(event) },
    ...content.events.sections.filter(row => /youth|pathfinder|adventurer/i.test(row.title)).map(row => ({ ...row, linkLabel: 'View event', linkUrl: eventPath(row) })),
  ];
  return (
    <section aria-labelledby="youth-events-heading" className="bg-church-beige py-16">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <h2 id="youth-events-heading" className="mb-8 font-title text-3xl text-church-blue sm:text-4xl">Events</h2>
        <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((section, index) => <PageCard key={index} section={section} index={index} />)}
        </div>
      </div>
    </section>
  );
}
