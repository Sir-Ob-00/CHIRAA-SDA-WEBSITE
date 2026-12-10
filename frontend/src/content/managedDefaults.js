import { story } from './storyDefaults.js';
import { churches } from './churchesDefaults.js';
import { statements } from './statementsDefaults.js';
import { clubs } from './clubsDefaults.js';
import { missionDefaults } from './missionDefaults.js';
import { ministryLayouts } from '../website/pages/Departments/ministryLayouts.js';
import { aboutResources } from '../website/pages/About/aboutResources.js';
import { womenResources } from '../website/pages/Departments/womenResources.js';
import { menResources } from '../website/pages/Departments/menResources.js';
import { childrenResources } from '../website/pages/Departments/childrenResources.js';
import { sabbathSchoolResources } from '../website/pages/Departments/sabbathSchoolResources.js';

export function extendManagedContent(content) {
  content = structuredClone(content);
  content.donate = { title: 'Donate & Tithe', description: 'Support our ministry and mission through your generous giving.', notice: 'Online giving options will be available here soon!' };
  delete content.home.newsletter;
  content.home.hero = {
    title: 'Welcome to Chiraa District', subtitle: 'Seventh-day Adventist Church',
    description: "Join our loving community as we worship together, grow in faith, and serve our neighbors. Experience God's love in a welcoming environment where everyone belongs.",
    image: '/images/1.jpg', imageAlt: 'Chiraa SDA Church',
    primaryLabel: 'Upcoming Events', primaryUrl: '/events', secondaryLabel: 'Visit Us', secondaryUrl: '/contact',
  };
  content.home.worship.prayers = 'Prayers: 7:30 AM';
  content.home.worship.churches = ['Central Church', 'Newtown Church', 'Maranatha Church'].map(title => ({ title, address: 'Chiraa District, Ghana', directionsUrl: '/contact' }));
  for (const key of ['clockIcon', 'locationIcon', 'churchName', 'address', 'directionsUrl']) delete content.home.worship[key];
  for (const key of ['children', 'music', 'sabbathSchool']) delete content.home.ministries[key];
  for (const key of ['youth', 'women', 'men']) delete content.home.ministries[key].icon;
  content.about.story = { title: 'Our Story', description: story.join('\n') };
  content.about.localChurches = churches.map(title => ({ title }));
  content.about.resources = aboutResources;
  content.about.generalHeading = 'General';
  content.contact.churches = ['Central Church', 'Newtown Church', 'Maranatha Church'].map(title => ({
    title, address: 'Chiraa District, Ghana', image: '/images/1.jpg', imageAlt: `${title} representative church building`,
    mapQuery: title === 'Central Church' ? 'CR28+HP4, Chira, Ghana' : `${title} Seventh-day Adventist Chiraa Ghana`,
  }));
  content.sermons.image = '/images/Sermon image.jpg';
  for (const [id, layout] of Object.entries(ministryLayouts)) {
    content[id].leader = { title: layout.leader, name: '[Name]', image: `/images/${layout.avatar}` };
    content[id].logo = `/images/ministries/${layout.logo}`;
    content[id].heroSlides = layout.photos;
    content[id].gallery = layout.photos;
    content[id].sections = missionDefaults[id].map(section => ({ ...section, linkLabel: '', linkUrl: '' }));
  }
  content.women.missionLink = { label: 'Read more', url: 'https://women.adventist.org/wm-mission' };
  content.men.missionLink = { label: 'Read more', url: 'https://toc.adventist.org/?page_id=738' };
  content['sabbath-school'].missionLink = { label: 'Read More', url: 'https://sspmadventist.org' };
  content.youth.leader = { title: 'District Youth Leader', name: '[Name]', image: '/images/Male avarter.png' };
  content.youth.logo = '/images/ministries/AY_Logo.png';
  content.youth.heroSlides = [1, 2, 3].map(n => ({ src: `/images/Youth group-${n}.jpg`, alt: `Youth ministry group photograph ${n}` }));
  content.youth.gallery = Array.from({ length: 8 }, (_, n) => ({ src: `/images/Youth-${n + 1}.jpg`, alt: `Youth gallery photograph ${n + 1}` }));
  content.youth.sections = statements.map(([title, description]) => ({ title, description }));
  content.youth.clubs = clubs.map(club => ({ title: club.name, image: `/images/${club.logo}`, linkUrl: club.url }));
  content.women.resources = womenResources;
  content.men.resources = [...aboutResources.slice(0, 6), ...menResources];
  content.children.resources = childrenResources;
  content['sabbath-school'].resources = sabbathSchoolResources;
  content.departments.resources = aboutResources.slice(0, 6);
  content.departments.sections = content.departments.sections.map(section => {
    const id = section.linkUrl.split('/').pop();
    const nextId = id === 'music' ? 'sabbath-school' : id;
    return { ...section, title: nextId === 'sabbath-school' ? 'Sabbath School/Personal Ministries' : section.title,
      image: content[nextId]?.logo || section.image, linkUrl: `/departments/${nextId}`,
      description: nextId === 'sabbath-school' ? content[nextId].intro : section.description,
      linkLabel: nextId === 'sabbath-school' ? 'Explore Sabbath School/Personal Ministries' : section.linkLabel };
  });
  content.events.sections = content.events.sections.map(section => ({ ...section,
    images: [{ src: '', alt: '' }], videos: [{ src: '', title: '' }],
  }));
  return content;
}
