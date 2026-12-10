export default function MinistryGallery({ photos }) {
  return (
    <section className="mt-16" aria-label="Ministry gallery">
      <h2 className="mb-8 font-title text-3xl text-church-blue sm:text-4xl">Gallery</h2>
      <div className="grid gap-5 sm:grid-cols-2">
        {photos.map(photo => <img key={photo.src} src={photo.src} alt={photo.alt} loading="lazy" className="aspect-[4/3] w-full rounded-xl object-cover" />)}
      </div>
    </section>
  );
}
