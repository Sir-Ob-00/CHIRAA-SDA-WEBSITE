

export default function PastorWelcomeSection({ content }) {
  return (
    <section className="py-16 bg-church-beige-light">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="order-2 lg:order-1">
            <h2 className="text-3xl md:text-4xl font-bold font-title text-church-text-dark mb-6"> {content.pastorWelcome.heading} </h2>
            <div className="prose prose-lg font-sans text-church-text-dark opacity-90">
              <p className="mb-4"> {content.pastorWelcome.welcomeMessage} </p>
              <p className="mb-4"> {content.pastorWelcome.missionMessage} </p>
              <p className="font-semibold text-church-blue"> {content.pastorWelcome.blessing} </p>
            </div>
            <div className="mt-6">
              <p className="font-semibold font-subtitle text-church-text-dark"> {content.pastorWelcome.pastorName} </p>
              <p className="text-sm font-body text-church-text-dark opacity-70"> {content.pastorWelcome.pastorRole} </p>
            </div>
          </div>
          <div className="order-1 lg:order-2">
            <div className="relative">
              <img 
                src={content.pastorWelcome.image} 
                alt={content.pastorWelcome.imageDescription} 
                className="rounded-lg shadow-xl w-full h-80 object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent rounded-lg"></div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
