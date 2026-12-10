import { ArrowUpRight, BookOpen } from 'lucide-react';

const resources = [
  { title: 'General Conference', links: [{ label: 'General Conference', url: 'https://gc.adventist.org/' }] },
  { title: 'Other departmental resources', links: [{ label: 'Revival and Reformation resources', url: 'https://www.revivalandreformation.org/resources/gc' }] },
  { title: 'Relevant Books', links: [{ label: 'AdventSource', url: 'https://www.adventsource.org/' }] },
  { title: 'Strategic Plan', links: [{ label: 'I Will Go', url: 'https://iwillgo.org/' }] },
  { title: 'Ten Days of Prayer', links: [{ label: 'Ten Days of Prayer', url: 'https://www.tendaysofprayer.org/' }] },
  { title: 'Sabbath School/Personal Ministry', links: [
    { label: 'Sabbath School and Personal Ministries', url: 'https://sspmadventist.org/' },
    { label: 'Sabbath School Net', url: 'https://ssnet.org/' },
  ] },
];

export default function ResourcesSection({ items = resources, additionalItems = [], title = 'Resources' }) {
  return (
    <section id="resources" aria-labelledby="resources-heading" className="bg-church-beige py-16">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mb-8 flex items-center gap-4 text-church-blue">
          <BookOpen size={30} aria-hidden="true" />
          <h2 id="resources-heading" className="font-title text-3xl sm:text-4xl">{title}</h2>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[...items, ...additionalItems].map(resource => (
            <article key={resource.title} className="rounded-xl border border-church-beige-dark bg-white p-6">
              <h3 className="font-subtitle text-xl font-semibold text-church-text-dark">{resource.title}</h3>
              <ul className="mt-5 space-y-4">
                {resource.links.map(link => (
                  <li key={link.url}>
                    <a href={link.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-start gap-2 font-body text-church-blue underline underline-offset-4 hover:text-church-blue-light">
                      {link.label}<ArrowUpRight size={18} aria-hidden="true" className="mt-1 shrink-0" />
                    </a>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
