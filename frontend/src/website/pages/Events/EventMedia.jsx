export default function EventMedia({ event }) {
  const images = [event.image, ...(event.images || []).map(item => item.src)].filter(Boolean);
  const videos = [...(event.videos || []).map(item => item.src), event.video,
    /\.(mp4|webm)(?:[?#]|$)/i.test(event.linkUrl || '') ? event.linkUrl : null].filter(Boolean);

  return (
    <div className="space-y-6">
      {[...new Set(images)].map(src => <img key={src} src={src} alt={event.imageAlt || event.title} className="max-h-[70vh] w-full rounded-2xl bg-church-beige object-contain" />)}
      {[...new Set(videos)].map(src => <video key={src} src={src} controls preload="metadata" aria-label={`${event.title} video`} className="w-full rounded-2xl bg-black">Your browser does not support video playback.</video>)}
    </div>
  );
}
