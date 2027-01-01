export function Prose({ title, intro, sections, draft }: { title: string; intro: string; sections: [string, string][]; draft?: boolean }) {
  return (
    <article className="wrap max-w-3xl py-12">
      <h1 className="h1">{title}</h1>
      <p className="mt-4 text-lg text-muted">{intro}</p>
      {draft && <p className="notice mt-5">Starter wording. Have a lawyer review and complete it before you launch.</p>}
      {sections.map(([h, body]) => <section key={h} className="mt-8"><h2 className="text-xl font-bold text-pine">{h}</h2><p className="mt-2 leading-relaxed">{body}</p></section>)}
    </article>
  );
}
