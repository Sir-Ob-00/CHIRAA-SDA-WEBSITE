import { Link } from 'react-router-dom';

export default function FeaturedSermonCard({ sermon }) {
  return (
        <div className="bg-church-beige rounded-2xl p-8 shadow-lg">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div>
              <h3 className="text-2xl font-bold font-subtitle text-church-text-dark mb-4"> {sermon.sermonTitle} </h3>
              <p className="font-body text-church-text-dark opacity-80 mb-6 leading-relaxed"> {sermon.description} </p>
              <div className="space-y-2 mb-6">
                {sermon.speaker && (
                <p className="font-body text-church-text-dark">
                  <span className="font-semibold"> {sermon.speakerLabel} </span> {sermon.speaker} </p>
                )}
                {sermon.date && (
                <p className="font-body text-church-text-dark">
                  <span className="font-semibold"> {sermon.dateLabel} </span> {sermon.date} </p>
                )}
                {sermon.duration && (
                <p className="font-body text-church-text-dark">
                  <span className="font-semibold"> {sermon.durationLabel} </span> {sermon.duration} </p>
                )}
              </div>
              <Link 
                to={sermon.link} 
                className="inline-flex items-center bg-church-blue hover:bg-church-gold text-church-text-light hover:text-church-text-dark px-6 py-3 rounded-lg font-semibold font-button transition-all duration-300"
              > {sermon.buttonLabel} <svg className="ml-2 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h1m4 0h1m-6 4h.01M19 10a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </Link>
            </div>
            <div>
              <div className="bg-church-blue rounded-xl p-8 text-center shadow-lg">
                <div className="w-24 h-24 bg-church-gold rounded-full mx-auto mb-4 flex items-center justify-center">
                  <svg className="w-10 h-10 text-church-text-dark" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z"/>
                  </svg>
                </div>
                <p className="text-church-text-light font-body opacity-90"> {sermon.playerLabel} </p>
              </div>
            </div>
          </div>
        </div>
  );
}
