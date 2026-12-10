

export default function YouthIdentitySection({ sections }) {
  return (
    <section aria-label="Adventist Youth mission and commitments" className="space-y-10">
      {sections.map(({ title, description: text }) => (
        <div key={title}>
          <h2 className="font-title text-2xl text-church-blue sm:text-3xl">{title}</h2>
          <p className="mt-4 font-body text-lg leading-8 text-church-text-dark/80">{text}</p>
        </div>
      ))}
    </section>
  );
}
