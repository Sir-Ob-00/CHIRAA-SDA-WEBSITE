import { Link } from 'react-router-dom';


export default function MinistriesSection({ content, ministries }) {
  return (
    <section className="py-16 bg-church-beige-light">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold font-title text-church-text-dark mb-4"> {content.ministries.heading} </h2>
          <p className="text-lg font-body text-church-text-dark opacity-80 max-w-2xl mx-auto"> {content.ministries.intro} </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {/* Youth Ministry */}
          <div className="bg-church-beige rounded-xl shadow-lg p-6 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
            <div className="text-center mb-4">
              <div className="w-28 h-28 bg-white rounded-xl p-3 mx-auto mb-4 flex items-center justify-center">
                <img src={ministries.youth.logo} alt={`${content.ministries.youth.title} logo`} loading="lazy" className="h-full w-full object-contain" />
              </div>
              <h3 className="text-xl font-bold font-subtitle text-church-text-dark mb-2"> {content.ministries.youth.title} </h3>
            </div>
            <p className="font-body text-church-text-dark opacity-80 mb-4 text-center"> {content.ministries.youth.description} </p>
            <div className="text-center">
              <Link to={content.ministries.youth.link} className="text-church-blue hover:text-church-gold font-button font-semibold transition-colors"> {content.ministries.youth.buttonLabel} </Link>
            </div>
          </div>

          {/* Women's Ministry */}
          <div className="bg-church-beige rounded-xl shadow-lg p-6 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 hidden md:block">
            <div className="text-center mb-4">
              <div className="w-28 h-28 bg-white rounded-xl p-3 mx-auto mb-4 flex items-center justify-center">
                <img src={ministries.women.logo} alt={`${content.ministries.women.title} logo`} loading="lazy" className="h-full w-full object-contain" />
              </div>
              <h3 className="text-xl font-bold font-subtitle text-church-text-dark mb-2"> {content.ministries.women.title} </h3>
            </div>
            <p className="font-body text-church-text-dark opacity-80 mb-4 text-center"> {content.ministries.women.description} </p>
            <div className="text-center">
              <Link to={content.ministries.women.link} className="text-church-blue hover:text-church-gold font-button font-semibold transition-colors"> {content.ministries.women.buttonLabel} </Link>
            </div>
          </div>

          {/* Men's Ministry */}
          <div className="bg-church-beige rounded-xl shadow-lg p-6 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 hidden md:block">
            <div className="text-center mb-4">
              <div className="w-28 h-28 bg-white rounded-xl p-3 mx-auto mb-4 flex items-center justify-center">
                <img src={ministries.men.logo} alt={`${content.ministries.men.title} logo`} loading="lazy" className="h-full w-full object-contain" />
              </div>
              <h3 className="text-xl font-bold font-subtitle text-church-text-dark mb-2"> {content.ministries.men.title} </h3>
            </div>
            <p className="font-body text-church-text-dark opacity-80 mb-4 text-center"> {content.ministries.men.description} </p>
            <div className="text-center">
              <Link to={content.ministries.men.link} className="text-church-blue hover:text-church-gold font-button font-semibold transition-colors"> {content.ministries.men.buttonLabel} </Link>
            </div>
          </div>


        </div>
        <div className="mt-8 text-center">
          <Link to="/departments" className="inline-flex rounded-lg bg-church-blue px-8 py-3 font-button font-semibold text-church-text-light transition-colors hover:bg-church-blue-dark">All Department</Link>
        </div>
      </div>
    </section>
  );
}
