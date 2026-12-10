import { ArrowUpRight, MapPin } from 'lucide-react';



export default function DistrictChurches({ churches }) {
  return (
    <section id="district-churches" className="mx-auto max-w-7xl scroll-mt-24 px-5 pb-16 sm:px-8">
      <div className="mb-8">
        <h2 className="font-title text-3xl text-church-blue sm:text-4xl">Our district churches</h2>
        <p className="mt-3 font-body leading-7 text-slate-600">Find a congregation and plan your visit. Maps search by church name; confirm the destination before travelling.</p>
      </div>
      <div className="grid gap-7 md:grid-cols-3">
        {churches.map(church => {
          const name = church.title;
          const query = church.mapQuery;
          const encoded = encodeURIComponent(query);
          const directions = `https://www.google.com/maps/dir/?api=1&destination=${encoded}`;
          return (
            <article key={name} className="overflow-hidden rounded-2xl border border-church-beige-dark bg-white">
              <img src={church.image} alt={church.imageAlt} loading="lazy" className="aspect-[16/10] w-full object-cover" />
              <div className="p-6">
                <h3 className="font-title text-2xl text-church-blue">{name}</h3>
                <p className="mt-3 flex items-center gap-2 font-body text-sm text-slate-600"><MapPin size={17} aria-hidden="true" />{church.address}</p>
                <p className="mt-2 text-xs text-slate-500">Representative church image</p>
              </div>
              <iframe title={`Google Map search for ${name}, Chiraa`} src={`https://maps.google.com/maps?q=${encoded}&output=embed`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-52 w-full border-0" allowFullScreen />
              <div className="p-6">
                <a href={directions} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-lg bg-church-blue px-5 py-3 font-button text-sm font-semibold text-white hover:bg-church-blue-dark" aria-label={`Get directions to ${name} in Google Maps`}>Get Directions<ArrowUpRight size={17} aria-hidden="true" /></a>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
