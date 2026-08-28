export function PageHeader({
  title,
  eyebrow,
  description,
}: {
  title: string;
  eyebrow?: string;
  description?: string;
}) {
  return (
    <header className="mb-8">
      {eyebrow ? <p className="text-xs font-medium uppercase tracking-[0.22em] text-neutral-400">{eyebrow}</p> : null}
      <h2 className="mt-2 text-3xl font-semibold tracking-tight text-neutral-950">{title}</h2>
      {description ? <p className="mt-2 max-w-xl text-sm leading-6 text-neutral-500">{description}</p> : null}
    </header>
  );
}
