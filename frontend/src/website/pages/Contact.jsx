import ContentAvailability from '../components/ContentAvailability';
import { useWebsiteContent } from '../../content/useWebsiteContent'
import ContactHero from './Contact/ContactHero'
import DistrictChurches from './Contact/DistrictChurches'
import ContactDetails from './Contact/ContactDetails'
import VisitInformation from './Contact/VisitInformation'
import ContactForm from './Contact/ContactForm'

export default function Contact() {
  const content = useWebsiteContent().contact
  return (
    <div className="bg-church-beige-light"><ContactHero content={content} /><div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:px-8 lg:grid-cols-2 lg:gap-16"><div className="space-y-8"><ContactDetails content={content} /><VisitInformation content={content} /></div><ContactForm content={content} /></div><ContentAvailability section="contact" field="churches"><DistrictChurches churches={content.churches} /></ContentAvailability></div>
  )
}
