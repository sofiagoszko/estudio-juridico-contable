import type { ReactNode, Ref } from 'react';

interface PageTitleProps {
  children: ReactNode;
  ref?: Ref<HTMLHeadingElement>;
}

export function PageTitle({ children, ref }: PageTitleProps) {
  return (
    <h1 ref={ref} tabIndex={-1} className="font-serif text-h2 text-night-900 outline-none">
      {children}
    </h1>
  );
}
