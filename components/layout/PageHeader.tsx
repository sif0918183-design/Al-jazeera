import type { ReactNode } from 'react';

export function PageHeader({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden bg-ink-900 text-surface">
      <div className="pointer-events-none absolute inset-0 pattern-lines opacity-40" aria-hidden />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 85% 15%, rgba(200,162,74,0.16), transparent 45%), radial-gradient(circle at 10% 90%, rgba(15,81,50,0.55), transparent 55%)',
        }}
        aria-hidden
      />
      <div className="container-page relative py-12 sm:py-16">
        {eyebrow ? <p className="mb-3 text-sm font-semibold text-accent-300">{eyebrow}</p> : null}
        <h1 className="max-w-3xl text-3xl text-white sm:text-4xl">{title}</h1>
        {description ? <p className="mt-4 max-w-2xl text-sm leading-8 text-ink-300 sm:text-base">{description}</p> : null}
        {children ? <div className="mt-6">{children}</div> : null}
      </div>
      <div className="h-1 w-full bg-gradient-to-l from-primary-500 via-accent-400 to-primary-500" aria-hidden />
    </section>
  );
}
