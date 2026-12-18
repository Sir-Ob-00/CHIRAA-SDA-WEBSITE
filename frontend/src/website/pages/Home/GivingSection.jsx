import { Link } from 'react-router-dom';

export default function AnnouncementSection({ content }) {
  return (
    <section aria-label="Announcement" className="py-16 bg-church-olive">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h2 className="text-3xl md:text-4xl font-bold font-title text-church-text-light mb-4"> {content.giving.heading} </h2>
        <p className="text-lg font-body text-church-text-light opacity-90 mb-8"> {content.giving.paragraph} </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link 
            to={content.giving.link} 
            className="bg-church-gold hover:bg-church-gold-dark text-church-text-dark px-8 py-3 rounded-lg font-semibold font-sans transition-all duration-300 transform hover:scale-105"
          > {content.giving.buttonLabel} </Link>
          <Link 
            to={content.giving.link2} 
            className="border-2 border-church-text-light text-church-text-light hover:bg-church-text-light hover:text-church-olive px-8 py-3 rounded-lg font-semibold font-sans transition-all duration-300"
          > {content.giving.buttonLabel2} </Link>
        </div>
      </div>
    </section>
  );
}
