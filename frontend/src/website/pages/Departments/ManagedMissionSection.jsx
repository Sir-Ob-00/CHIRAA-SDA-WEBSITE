import { ContentLink, SectionLink } from '../../components/PublicPage';

export default function ManagedMissionSection({ content, contentId }) {
  return (
    <section aria-label="Ministry mission and activities" className="space-y-10">
      {content.sections.map((section, index) => (
        <div key={index}>
          <h2 className="font-title text-2xl text-church-blue sm:text-3xl">{section.title}</h2>
          {section.description.split('\n\n').map((paragraph, n) => (
            contentId === 'women' && n === 0 ?
              <blockquote key={n} className="mt-4 border-l-4 border-church-gold pl-6 font-quote text-2xl font-bold italic leading-9 text-church-blue">{paragraph}</blockquote> :
              <p key={n} className="mt-4 whitespace-pre-line font-body text-lg leading-8 text-church-text-dark/80">{paragraph}</p>
          ))}
          {!!section.items?.length && <ol className="mt-5 list-decimal space-y-4 pl-6 font-body text-lg leading-8 text-church-text-dark/80">
            {section.items.map((item, n) => <li key={n}>{contentId === 'children' && item.text.includes(',') ? <><strong>{item.text.slice(0, item.text.indexOf(','))}</strong>{item.text.slice(item.text.indexOf(','))}</> : item.text}</li>)}
          </ol>}
          <SectionLink section={section} />
        </div>
      ))}
      {content.missionLink && <ContentLink to={content.missionLink.url} className="inline-block font-semibold text-church-blue underline underline-offset-4">{content.missionLink.label}</ContentLink>}
    </section>
  );
}
