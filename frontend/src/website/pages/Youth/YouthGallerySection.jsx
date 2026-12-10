export default function YouthGallerySection({ photos }) {
  return (
    <section aria-labelledby="youth-gallery-heading" className="mt-16">
      <h2 id="youth-gallery-heading" className="mb-8 font-title text-3xl text-church-blue sm:text-4xl">Gallery</h2>
      <div className="grid gap-5 sm:grid-cols-2">
        {photos.map((photo, index) => (
          <img key={index} src={photo.src} alt={photo.alt} loading="lazy" className="aspect-[4/3] w-full rounded-xl object-cover" />
        ))}
      </div>
    </section>
  );
}
