import type { ReactNode } from 'react';

export function PageTitle({ children }: { children: ReactNode }) {
  return (
    <h1 tabIndex={-1} className="font-serif text-h2 text-night-900 outline-none">
      {children}
    </h1>
  );
}
