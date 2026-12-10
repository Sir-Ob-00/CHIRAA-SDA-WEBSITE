

export default function OurStorySection({ story }) {
  return (
    <section id="story" className="scroll-mt-28 rounded-2xl border border-church-beige-dark bg-white p-7 sm:p-12">
      <p className="mb-4 font-button text-xs font-semibold uppercase tracking-widest text-church-blue">Chiraa District</p>
      <h2 className="font-title text-3xl text-church-blue sm:text-4xl">{story.title}</h2>
      <div className="mt-6 space-y-2 font-body leading-8 text-slate-600">
        <p className="whitespace-pre-line">{story.description}</p>
      </div>
    </section>
  );
}
