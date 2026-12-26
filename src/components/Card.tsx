import type { ReactNode } from 'react';

interface CardProps {
  id?: string;
  title: string;
  actions?: ReactNode;
  children: ReactNode;
}

export function Card({ id, title, actions, children }: CardProps) {
  return (
    <article
      id={id}
      className="flex scroll-mt-header flex-col gap-3 rounded border border-line bg-white px-7 py-8 transition-colors focus-within:border-night-900 hover:border-night-900 hover:shadow-card"
    >
      <h3 className="font-serif text-h3 font-bold text-night-900">{title}</h3>
      <p className="text-body-sm">{children}</p>
      {actions && <div className="mt-auto flex flex-wrap gap-x-5 gap-y-1 pt-3">{actions}</div>}
    </article>
  );
}
