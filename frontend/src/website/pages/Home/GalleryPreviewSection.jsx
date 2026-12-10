import CurvedGallery from './CurvedGallery';
import { Link } from 'react-router-dom';

export default function GalleryPreviewSection({ content }) {
  return (
    <section className="overflow-hidden py-16 bg-church-beige-light">
      <div className="w-full mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold font-title text-church-text-dark mb-4"> {content.gallery.heading} </h2>
          <p className="text-lg font-body text-church-text-dark opacity-80"> {content.gallery.paragraph} </p>
        </div>
        <CurvedGallery images={content.gallery.images} />
        <div className="text-center">
          <Link 
            to={content.gallery.link} 
            className="inline-flex items-center bg-church-blue hover:bg-church-gold text-church-text-light hover:text-church-text-dark px-8 py-3 rounded-lg font-semibold font-button transition-all duration-300 transform hover:scale-105"
          > {content.gallery.buttonLabel} <svg className="ml-2 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </Link>
        </div>
      </div>
    </section>
  );
}
