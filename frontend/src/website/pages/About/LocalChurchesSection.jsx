import { Church } from 'lucide-react';



export default function LocalChurchesSection({ churches }) {
  return (
    <section id="local-churches" className="scroll-mt-28">
      <h2 className="font-title text-3xl text-church-blue sm:text-4xl">Our Local Churches</h2>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {churches.map(({ title: name }) => (
          <li key={name} className="flex items-center gap-4 rounded-xl border border-church-beige-dark bg-white p-5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-church-beige text-church-blue"><Church size={23} aria-hidden="true" /></span>
            <span className="font-subtitle font-semibold text-church-text-dark">{name}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
