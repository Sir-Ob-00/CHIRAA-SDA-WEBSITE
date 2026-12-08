import { Link } from 'react-router-dom'
import { useWebsiteContent } from '../../../content/useWebsiteContent'

export default function Footer() {
  const content = useWebsiteContent().footer
  return (
    <footer className="bg-church-blue text-church-text-light">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          {content.columns.map((column, index) => (
            <div key={index}>
              {index === 0 && <div className="mb-5 flex items-center gap-3">
                <img src={content.logo} alt={`${content.churchName} Logo`} className="h-10 w-10 object-contain" />
                <div><h3 className="font-title text-lg font-bold">{content.churchName}</h3><p className="font-body text-xs opacity-90">{content.subtitle}</p></div>
              </div>}
              <h4 className="mb-4 font-subtitle text-lg font-semibold">{column.title}</h4>
              <ul className="space-y-2 font-body text-sm">
                {column.links.map((link, i) => <li key={i}><Link to={link.path} className="opacity-80 transition-colors hover:text-church-gold hover:opacity-100">{link.name}</Link></li>)}
              </ul>
            </div>
          ))}
          <div>
            <h4 className="mb-4 font-subtitle text-lg font-semibold">{content.contactTitle}</h4>
            <div className="space-y-3 font-body text-sm">
              <div><p className="font-semibold">{content.churchLocation}</p><p className="whitespace-pre-line opacity-80">{content.address}</p></div>
              <div className="opacity-80">{content.phone && !/[xX]/.test(content.phone) && <p><a href={`tel:${content.phone.replace(/[^+0-9]/g, '')}`}>{content.phone}</a></p>}<p>{content.email}</p></div>
              <div className="opacity-80"><p className="font-semibold">{content.worshipLabel}</p><p className="whitespace-pre-line">{content.worshipTimes}</p></div>
              {content.directionsUrl && <Link to={content.directionsUrl} className="inline-block font-semibold text-church-gold hover:text-church-gold-light">{content.directionsLabel}</Link>}
            </div>
          </div>
        </div>
        <div className="mt-8 flex flex-col items-center justify-between gap-6 border-t border-church-olive-light pt-8 md:flex-row">
          <nav aria-label="Social media" className="flex flex-wrap gap-4 text-sm">
            {content.socialLinks.filter(link => link.path && link.path !== '#').map((link, index) => <a key={index} href={link.path} className="hover:text-church-gold">{link.name}</a>)}
          </nav>
          <div className="text-center"><p className="font-body text-sm opacity-80">© {new Date().getFullYear()} {content.copyright}</p><p className="mt-1 text-xs opacity-70">{content.credit}</p></div>
        </div>
      </div>
    </footer>
  )
}
