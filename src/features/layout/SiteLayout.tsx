import { useState, type ReactNode } from 'react';
import type { PublicContent } from '@shared/content/schema';
import { Footer } from '@/features/layout/Footer';
import { Header } from '@/features/layout/Header';
import { ANCHORS } from '@/features/layout/navigation';

interface SiteLayoutProps {
  content: Pick<PublicContent, 'areas' | 'profesionales' | 'footer'>;
  solidHeader?: boolean;
  children: ReactNode;
}

export function SiteLayout({ content, solidHeader = false, children }: SiteLayoutProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <a
        href={`#${ANCHORS.content}`}
        inert={menuOpen}
        className="on-night fixed -top-25 left-4 z-30 inline-flex min-h-11 items-center rounded border-2 border-night-900 bg-white px-5 text-base font-semibold text-night-900 no-underline focus:top-3"
      >
        Saltar al contenido
      </a>
      <Header
        content={content}
        solid={solidHeader}
        menuOpen={menuOpen}
        onMenuOpenChange={setMenuOpen}
      />
      <main id={ANCHORS.content} tabIndex={-1} inert={menuOpen} className="outline-none">
        {children}
      </main>
      <Footer content={content} inert={menuOpen} />
    </>
  );
}
