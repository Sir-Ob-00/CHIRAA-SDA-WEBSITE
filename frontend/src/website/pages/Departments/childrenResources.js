export const childrenResources = [
  ['Children Sabbath School', 'https://www.aliveinjesus.info/'],
  ['Child Protection', 'https://children.adventist.org/child-protection'],
  ['For Leaders', 'https://children.adventist.org/resources-for-leaders-and-teachers'],
  ['For Children', 'https://www.faithfinders.com/'],
  ['Pioneer Adventurer', 'https://ellenwhite.org/pioneer-adventures'],
  ['Stewardship for Children', 'https://stewardship.adventist.org/younger-generations-materials'],
].map(([title, url]) => ({ title, links: [{ label: title, url }] }));
