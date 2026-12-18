import { publishedEventCards } from '../../../content/eventCards'

export function eventPath(event) {
  const slug = event.title.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `/events/${slug}`;
}

export function allEvents(content) {
  const upcoming = content.home.upcomingEvents;
  return [
    ...publishedEventCards(content.events),
    ...['campMeeting', 'pathfinderHomecoming', 'sabbathWorship'].map(key => {
      const event = upcoming[key];
      return { ...event, imageAlt: event.imageDescription, linkUrl: event.link, linkLabel: event.buttonLabel };
    }),
  ];
}

export function featuredEvents(content) {
  const seen=new Set()
  return allEvents(content).filter(event=>{
    const key=eventPath(event)
    if(!event.title?.trim() || seen.has(key))return false
    seen.add(key);return true
  }).slice(0,3).map(event=>({...event,imageDescription:event.imageDescription || event.imageAlt || event.title,badge:event.badge || 'Church event',buttonLabel:event.buttonLabel || 'View event'}))
}
