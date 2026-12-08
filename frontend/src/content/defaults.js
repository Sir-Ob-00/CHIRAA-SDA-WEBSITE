import { publicPageDefaults } from './publicPageDefaults.js'
import { homeDefaults } from './homeDefaults.js'
import { navigationDefaults } from './navigationDefaults.js'
import { resolveStaticImages } from './staticImages.js'

export const defaultContent = resolveStaticImages({
  customPages: [],
  home: homeDefaults,
  ...publicPageDefaults,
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
})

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
