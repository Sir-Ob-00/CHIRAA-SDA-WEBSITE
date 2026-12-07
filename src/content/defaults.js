import { homeDefaults } from './homeDefaults'
import { navigationDefaults } from './navigationDefaults'

const ministry = (title, intro, image = '/images/1.jpg') => ({
  title, intro, image, imageAlt: title,
  sections: [
    { title: 'Our mission', description: intro, image: '', imageAlt: '', linkLabel: 'Get involved', linkUrl: '/contact' },
    { title: 'Worship, fellowship and service', description: 'Demo content: join our regular gatherings, Bible study and community outreach. Contact the district office for current meeting times.', image: '', imageAlt: '', linkLabel: 'Contact the church', linkUrl: '/contact' },
  ],
})

export const defaultContent = {
  customPages: [],
  home: homeDefaults,
  about: {
    title: 'About Chiraa District SDA',
    intro: 'A community of faith, hope and service in Chiraa, Ghana.',
    image: '/images/1.jpg', imageAlt: 'Our church community',
    sections: [
      { title: 'Our mission', description: 'Demo content: we share the love of Jesus through worship, Bible study and practical service to our neighbours.', image: '', imageAlt: '', linkLabel: 'Visit us', linkUrl: '/contact' },
      { title: 'Our beliefs', description: 'Demo content: as Seventh-day Adventists, we celebrate the Sabbath and look forward to the return of Jesus Christ.', image: '', imageAlt: '', linkLabel: '', linkUrl: '' },
      { title: 'Our history', description: 'Demo content: this section will tell the story of the Chiraa district, its congregations and the people who built this community.', image: '', imageAlt: '', linkLabel: '', linkUrl: '' },
    ],
  },
  departments: {
    title: 'Church Departments', intro: 'Find a place to grow, serve and belong.', image: '', imageAlt: '',
    sections: [
      ['Youth Ministries', 'Faith, friendship and leadership for our young people.', 'youth'],
      ["Women’s Ministry", 'Encouraging women through fellowship and service.', 'women'],
      ["Men’s Ministry", 'Growing in faith and supporting our families.', 'men'],
      ["Children’s Ministry", 'Helping children discover the love of Jesus.', 'children'],
      ['Music Department', 'Leading our church in worship and praise.', 'music'],
    ].map(([title, description, slug]) => ({ title, description, image: '', imageAlt: '', linkLabel: 'Explore ministry', linkUrl: `/departments/${slug}` })),
  },
  youth: ministry('Youth Ministries', 'Demo content: empowering young people to grow in faith, leadership and service.'),
  women: ministry('Women’s Ministry', 'Demo content: supporting women in their spiritual journey through prayer, fellowship and outreach.', '/images/women_ministries.jpg'),
  men: ministry('Men’s Ministry', 'Demo content: building Christian character and serving our families and community.'),
  children: ministry('Children’s Ministry', 'Demo content: nurturing young hearts through Bible stories, music and Sabbath School.'),
  music: ministry('Music Department', 'Demo content: praising God through choir, instrumental music and congregational worship.'),
  events: {
    title: 'Events & Announcements', intro: 'Gather with us for worship, fellowship and community service.', image: '', imageAlt: '',
    sections: [
      { title: 'Sabbath Worship', description: 'Demo event • Every Saturday • 9:00 AM – 12:30 PM. Join our church family for Sabbath School and Divine Service.', image: '/images/anniversary_2.jpg', imageAlt: 'Church worship', linkLabel: 'Plan your visit', linkUrl: '/contact' },
      { title: 'Community Outreach', description: 'Demo event • Date to be confirmed. Help us serve our neighbours through a day of volunteering.', image: '/images/district_games.jpg', imageAlt: 'District community activities', linkLabel: 'Ask about volunteering', linkUrl: '/contact' },
    ],
  },
  sermons: {
    title: 'Sermons', intro: 'Messages to encourage your faith throughout the week.', image: '', imageAlt: '',
    sections: [
      { title: 'Faith Over Fear', description: 'Demo sermon • Pastor Isaac Kyeremeh • 45 minutes. Trusting God through seasons of uncertainty. Add the audio or video URL below when available.', image: '', imageAlt: '', linkLabel: 'Request the recording', linkUrl: '/contact' },
      { title: 'A Life of Service', description: 'Demo sermon: discovering everyday opportunities to share the love of Christ.', image: '', imageAlt: '', linkLabel: 'Learn more', linkUrl: '/contact' },
    ],
  },
  gallery: {
    title: 'Church Life Gallery', intro: 'Moments of worship, fellowship and service in our district.', image: '', imageAlt: '',
    sections: [
      { title: 'District Games', description: 'Demo caption: fellowship and community activities.', image: '/images/district_games.jpg', imageAlt: 'District Games', linkLabel: '', linkUrl: '' },
      { title: 'Anniversary Celebration', description: 'Demo caption: celebrating God’s faithfulness together.', image: '/images/anniversary_2.jpg', imageAlt: 'Church anniversary celebration', linkLabel: '', linkUrl: '' },
      { title: 'Women’s Ministry', description: 'Demo caption: our ministry in action.', image: '/images/women_ministries.jpg', imageAlt: 'Women’s ministry gathering', linkLabel: '', linkUrl: '' },
    ],
  },
  contact: {
    title: 'Contact Us', intro: 'We welcome visitors and new members. Get in touch or join us for worship.',
    churchName: 'Chiraa SDA Central Church', address: 'Chiraa District, Ghana',
    phone: '+233 XXX XXX XXX', email: 'info@chiraasda.org',
    worshipTimes: 'Sabbath School: Saturday 9:00 AM\nDivine Service: Saturday 11:00 AM',
    visitTitle: 'Visit Us', visitText: 'Demo content: our welcome team will help you find your way and feel at home.',
    directionsLabel: 'Ask for directions', directionsUrl: 'mailto:info@chiraasda.org',
  },
  navbar: navigationDefaults,
  footer: {
    churchName: 'Chiraa SDA District', subtitle: 'Seventh-day Adventist Church', logo: '/logos/Church logo white.png',
    columns: [
      { title: 'About Us', links: [{ name: 'Who We Are', path: '/about' }, { name: 'Mission & Beliefs', path: '/about#mission' }, { name: 'Church History', path: '/about#history' }] },
      { title: 'Quick Links', links: [{ name: 'Home', path: '/' }, { name: 'Events', path: '/events' }, { name: 'Sermons', path: '/sermons' }, { name: 'Gallery', path: '/gallery' }, { name: 'Donate', path: '/donate' }, { name: 'Contact', path: '/contact' }, { name: 'Dashboard', path: '/cdsdac' }] },
      { title: 'Departments', links: [{ name: 'Youth Ministries', path: '/departments/youth' }, { name: 'Women’s Ministry', path: '/departments/women' }, { name: 'Men’s Ministry', path: '/departments/men' }, { name: 'Children’s Ministry', path: '/departments/children' }, { name: 'Music Department', path: '/departments/music' }] },
    ],
    contactTitle: 'Contact Info', churchLocation: 'Chiraa SDA Central Church', address: 'Chiraa District, Ghana',
    phone: '+233 XXX XXX XXX', email: 'chiraasda@gmail.com', worshipLabel: 'Worship', worshipTimes: 'Sat 9:00 AM – 12:30 PM',
    directionsLabel: 'Get Directions', directionsUrl: '/contact',
    socialLinks: [{ name: 'Facebook', path: '#' }, { name: 'YouTube', path: '#' }, { name: 'Instagram', path: '#' }],
    copyright: 'Chiraa SDA Church. All rights reserved.', credit: 'Designed by Owusu Boateng',
  },
}

export const wcmSections = [
  { id: 'home', label: 'Home', path: '/', note: 'Edit all nine sections below the hero. The hero is kept unchanged.' },
  { id: 'about', label: 'About', path: '/about' },
  { id: 'departments', label: 'Departments', path: '/departments' },
  { id: 'youth', label: 'Youth Ministries', path: '/departments/youth', department: true },
  { id: 'women', label: 'Women’s Ministry', path: '/departments/women', department: true },
  { id: 'men', label: 'Men’s Ministry', path: '/departments/men', department: true },
  { id: 'children', label: 'Children’s Ministry', path: '/departments/children', department: true },
  { id: 'music', label: 'Music Department', path: '/departments/music', department: true },
  { id: 'events', label: 'Events', path: '/events' },
  { id: 'sermons', label: 'Sermons', path: '/sermons' },
  { id: 'gallery', label: 'Gallery', path: '/gallery' },
  { id: 'contact', label: 'Contact', path: '/contact' },
  { id: 'navbar', label: 'Navbar', path: '/', note: 'Changes apply to the navigation on every public page, including mobile menus.' },
  { id: 'footer', label: 'Footer', path: '/', note: 'Changes apply to the footer on every public page.' },
]
