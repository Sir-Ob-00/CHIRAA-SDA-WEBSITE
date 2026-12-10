export function eventPath(event) {
  const slug = event.title.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `/events/${slug}`;
}

export function allEvents(content) {
  const upcoming = content.home.upcomingEvents;
  return [
    ...content.events.sections,
    ...['campMeeting', 'pathfinderHomecoming', 'sabbathWorship'].map(key => {
      const event = upcoming[key];
      return { ...event, imageAlt: event.imageDescription, linkUrl: event.link, linkLabel: event.buttonLabel };
    }),
  ];
}
