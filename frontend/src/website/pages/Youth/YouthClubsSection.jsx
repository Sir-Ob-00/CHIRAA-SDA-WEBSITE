import { ArrowUpRight } from 'lucide-react';



export default function YouthClubsSection({ clubs }) {
  return (
    <section aria-labelledby="youth-clubs-heading" className="py-16">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <h2 id="youth-clubs-heading" className="mb-8 font-title text-3xl text-church-blue sm:text-4xl">Clubs and Links</h2>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {clubs.map(club => (
            <a key={club.linkUrl} href={club.linkUrl} target="_blank" rel="noopener noreferrer" aria-label={`${club.title} — opens in a new tab`}
              className="group flex flex-col rounded-2xl border border-church-beige-dark bg-white p-6 shadow-sm transition-shadow hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-church-blue">
              <img src={club.image} alt={`${club.title} logo`} loading="lazy" className="h-44 w-full object-contain p-3" />
              <span className="mt-6 flex items-center justify-between gap-3 font-subtitle text-lg font-semibold text-church-blue">
                {club.title}<ArrowUpRight size={20} aria-hidden="true" className="shrink-0" />
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
