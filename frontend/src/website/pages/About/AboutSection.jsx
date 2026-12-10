import { SectionLink } from '../../components/PublicPage'

function AboutDescription({ section }) {
  const mission = section.title.toLowerCase() === 'our mission';
  const history = section.title.toLowerCase() === 'our history';
  const phrase = mission ? 'Seventh-day Adventist Church' : history ? 'Seventh-day Adventists' : '';
  const position = phrase ? section.description.indexOf(phrase) : -1;
  if (position < 0) return section.description;
  const before = section.description.slice(0, position);
  const after = section.description.slice(position + phrase.length);
  return <>{before}<a href={mission ? 'https://adventist.org/' : 'https://adventist.org/identity'} className="font-bold text-church-blue underline underline-offset-4">{phrase}</a>{mission ? <strong>{after}</strong> : after}</>;
}

export default function AboutSection({ section, index }) {
  return (
    <section id={section.title.toLowerCase().replace(/^our /, '').replace(/\s+/g, '-')} className="grid scroll-mt-28 items-center gap-8 lg:grid-cols-2 lg:gap-16">{section.image && <img src={section.image} alt={section.imageAlt || ''} loading="lazy" className={`aspect-[4/3] w-full rounded-2xl object-cover ${index % 2 ? 'lg:order-2' : ''}`} />}<div className={!section.image ? 'lg:col-span-2 lg:max-w-3xl' : ''}><p className="mb-4 text-xs font-bold tracking-[0.2em] text-church-blue/60">{String(index + 1).padStart(2, '0')} / OUR COMMUNITY</p><h2 className="font-title text-3xl text-church-blue sm:text-4xl">{section.title}</h2><p className="mt-6 whitespace-pre-line leading-8 text-slate-600"><AboutDescription section={section} /></p><SectionLink section={section} /></div></section>
  )
}
