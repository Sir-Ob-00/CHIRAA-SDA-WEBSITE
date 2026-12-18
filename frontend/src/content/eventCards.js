export function publishedEventCards(events) {
  const cards=Array.isArray(events.sections)?events.sections:[]
  if(!events.includeHeaderAsCard || !events.title?.trim())return cards
  const title=events.title.trim()
  const linked={title,description:events.intro || '',image:events.image || '',imageAlt:events.imageAlt || title,date:events.date || '',time:events.time || '',venue:events.venue || '',linkLabel:'View event',linkUrl:'/events'}
  return [linked,...cards.filter(card=>card.title?.trim().toLowerCase()!==title.toLowerCase())]
}
