import { Link } from 'react-router-dom';
import { Clock3, MapPin } from 'lucide-react';

export default function WorshipSection({ content }) {
  return (
    <section className="py-16 bg-church-beige-light">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-2xl shadow-xl p-8 lg:p-12">
          <div className="text-center">
            <h2 className="text-3xl md:text-4xl font-bold font-title text-church-text-dark mb-6"> {content.worship.heading} </h2>
            <p className="text-lg font-body text-church-text-dark opacity-80 mb-8 max-w-3xl mx-auto"> {content.worship.intro} </p>
            <div className="mb-8">
              <div className="text-center mt-10">
                <div className="w-16 h-16 bg-church-blue rounded-full mx-auto mb-4 flex items-center justify-center">
                  <Clock3 size={28} className="text-church-text-light" aria-hidden="true" />
                </div>
                <h3 className="text-xl font-bold font-subtitle text-church-text-dark mb-2"> {content.worship.timesHeading} </h3>
                <p className="font-body text-church-text-dark opacity-80">{content.worship.prayers}<br/> {content.worship.sabbathSchool} <br/> {content.worship.divineService} <br/> {content.worship.worshipDay} </p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-church-gold rounded-full mx-auto mb-4 flex items-center justify-center">
                  <MapPin size={28} className="text-church-text-dark" aria-hidden="true" />
                </div>
                <h3 className="text-xl font-bold font-sans text-church-text-dark mb-2"> {content.worship.locationHeading} </h3>
                <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
                  {content.worship.churches.map(church => (
                    <div key={church.title} className="rounded-xl bg-church-beige-light p-6">
                      <h4 className="font-subtitle text-lg font-semibold text-church-text-dark">{church.title}</h4>
                      <p className="mt-2 font-body text-church-text-dark opacity-80">{church.address}</p>
                      <Link to={church.directionsUrl} className="mt-4 inline-block font-button text-church-blue hover:text-church-gold transition-colors" aria-label={`Get directions to ${church.title}`}>
                        {content.worship.directionsLabel}
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <Link 
              to={content.worship.visitUrl} 
              className="inline-flex items-center bg-church-blue hover:bg-church-gold text-church-text-light hover:text-church-text-dark px-8 py-4 rounded-lg font-semibold font-sans text-lg transition-all duration-300 transform hover:scale-105"
            > {content.worship.visitLabel} <svg className="ml-2 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
