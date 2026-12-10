import { ContentLink } from '../../components/PublicPage'

export default function VisitInformation({ content }) {
  return (
    <section className="rounded-2xl bg-church-blue p-7 text-white sm:p-9"><h2 className="font-title text-2xl">{content.visitTitle}</h2><p className="mt-4 whitespace-pre-line leading-7 text-blue-50">{content.visitText}</p>{content.directionsLabel && content.directionsUrl && <ContentLink to={content.directionsUrl} className="mt-6 inline-flex rounded-lg bg-church-gold px-5 py-3 font-semibold text-church-blue">{content.directionsLabel}</ContentLink>}</section>
  )
}
