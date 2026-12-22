import type { ReactNode } from 'react';

interface SkeletonProps {
  className?: string;
  children: ReactNode;
}

export function Skeleton({ className, children }: SkeletonProps) {
  return (
    <div className={className}>
      <span role="status" className="sr-only">
        Cargando…
      </span>
      {children}
    </div>
  );
}

export function SkeletonBlock({ className }: { className: string }) {
  return <span aria-hidden="true" className={`skeleton ${className}`} />;
}
