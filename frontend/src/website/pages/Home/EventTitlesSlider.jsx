export default function EventTitlesSlider({ content, events }) {
  const upcoming = content.upcomingEvents;
  const titles = (events || [upcoming.campMeeting, upcoming.pathfinderHomecoming, upcoming.sabbathWorship]).map(event=>event.title);

  return (
    <section aria-label="Upcoming event titles" className="event-titles-slider overflow-hidden border-y border-church-beige-dark bg-church-beige py-5 text-church-blue">
      <ul className="sr-only">
        {titles.map((title, index) => <li key={index}>Upcoming Event: {title}</li>)}
      </ul>
      <div className="event-titles-track" aria-hidden="true">
        {[0, 1].map(copy => (
          <div key={copy} className="event-titles-group">
            {titles.map((title, index) => (
              <span key={index} className="inline-flex items-center gap-8 pr-8 font-subtitle text-lg font-semibold md:text-xl">
                Upcoming Event: {title}<span className="text-church-gold-dark">|</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
