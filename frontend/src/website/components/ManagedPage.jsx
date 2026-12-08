import { Link } from 'react-router-dom'
import { useWebsiteContent } from '../../content/useWebsiteContent'

export default function ManagedPage({ contentId }) {
  const content = useWebsiteContent()[contentId]
  return <ManagedPageView content={content} />
}

export function ManagedPageView({ content }) {
  return (
    <div className="min-h-screen bg-church-beige-light py-16">
      <div className="mx-auto max-w-6xl space-y-10 px-4 sm:px-6 lg:px-8">
        <header className="mx-auto max-w-3xl text-center">
          <h1 className="mb-5 text-4xl font-bold font-title text-church-text-dark">{content.title}</h1>
          <p className="whitespace-pre-line text-lg text-church-text-dark/80">{content.intro}</p>
        </header>
        {content.image && <img src={content.image} alt={content.imageAlt} className="mx-auto max-h-96 w-full rounded-2xl object-cover shadow-sm" />}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {content.sections.map((section, index) => (
            <article key={index} id={section.title.toLowerCase().replace(/^our /, '').replace(/\s+/g, '-')} className="overflow-hidden rounded-xl bg-white shadow-sm">
              {section.image && <img src={section.image} alt={section.imageAlt} className="h-56 w-full object-cover" />}
              <div className="p-6">
                <h2 className="mb-3 text-xl font-bold text-church-blue">{section.title}</h2>
                <p className="whitespace-pre-line leading-relaxed text-church-text-dark/80">{section.description}</p>
                {section.linkLabel && section.linkUrl && <Link to={section.linkUrl} className="mt-5 inline-block font-semibold text-church-blue underline underline-offset-4">{section.linkLabel}</Link>}
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  )
}
