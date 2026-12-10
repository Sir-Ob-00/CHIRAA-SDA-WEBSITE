export const womenResources = [
  ['Devotional Book', 'https://women.adventist.org/womens-ministries-devotional-book'],
  ['Nurture Resource', 'https://women.adventist.org/nurture-resources'],
  ['Empower Resource', 'https://women.adventist.org/empower-resources'],
  ['Outreach resource', 'https://women.adventist.org/outreach-resources'],
  ['Ministering to Young Women', 'https://women.adventist.org/resources-for-young-women-and-teen-girls'],
].map(([title, url]) => ({ title, links: [{ label: title, url }] }));
