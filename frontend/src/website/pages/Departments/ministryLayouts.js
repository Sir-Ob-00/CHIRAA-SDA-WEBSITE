const image = (file, alt) => ({ src: `/images/${file}`, alt });

export const ministryLayouts = {
  women: {
    leader: "District Women's Ministry Leader", avatar: 'avarter female.png',
    logo: 'WM_logo_vector_color_turquoise.png',
    photos: [image('women_ministries.jpg', "Women's ministry gathering"), image('women_minitries_2.jpg', "Women's ministry activities")],
    eventPattern: /women/i,
  },
  men: {
    leader: "District Men's Ministry Leader", avatar: 'Male avarter.png',
    logo: 'Men_s_Ministries_logo_large.png',
    photos: [image('district_games.jpg', 'District community activities'), image('anniversary_3.jpg', 'District church celebration'), image('1.jpg', 'District church building')],
    eventPattern: /men[’']?s|\bmen\b/i,
  },
  children: {
    leader: "District Children's Ministry Leader", avatar: 'avarter female.png',
    logo: 'GC-Childrens-ministries-copy.webp',
    photos: [image('anniversary_2.jpg', 'District church gathering'), image('play_grounds.jpg', 'District community activities'), image('anniversary_3.jpg', 'District church celebration')],
    eventPattern: /children|adventurer/i,
  },
  'sabbath-school': {
    leader: 'District Sabbath School/Personal Ministries Leader', avatar: 'Male avarter.png',
    logo: 'sabbathschool-400x356-1.webp',
    photos: [image('1.jpg', 'District church building'), image('anniversary_2.jpg', 'District worship gathering'), image('district_games.jpg', 'District community activities')],
    eventPattern: /sabbath|bible|prayer|service/i,
  },
};
