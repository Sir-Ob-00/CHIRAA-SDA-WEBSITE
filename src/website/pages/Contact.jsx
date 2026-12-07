import { Link } from 'react-router-dom'
import { useWebsiteContent } from '../../content/useWebsiteContent'

export default function Contact() {
  const content = useWebsiteContent().contact
  return (
    <div className="min-h-screen bg-church-beige-light py-16">
      <div className="mx-auto max-w-5xl space-y-8 px-4 sm:px-6 lg:px-8">
        <header className="text-center"><h1 className="mb-5 font-title text-4xl font-bold text-church-text-dark">{content.title}</h1><p className="text-lg text-church-text-dark/80">{content.intro}</p></header>
        <div className="grid gap-10 rounded-2xl bg-white p-8 shadow-sm md:grid-cols-2">
          <div className="space-y-4 text-church-text-dark/80"><h2 className="text-xl font-bold text-church-blue">{content.churchName}</h2><p className="whitespace-pre-line">{content.address}</p><p>{content.phone}</p><p>{content.email}</p><p className="whitespace-pre-line">{content.worshipTimes}</p></div>
          <div><h2 className="mb-4 text-xl font-bold text-church-blue">{content.visitTitle}</h2><p className="whitespace-pre-line leading-relaxed text-church-text-dark/80">{content.visitText}</p>{content.directionsUrl && <Link to={content.directionsUrl} className="mt-6 inline-block rounded-lg bg-church-blue px-5 py-3 font-semibold text-white">{content.directionsLabel}</Link>}</div>
        </div>
      </div>
    </div>
  )
}
