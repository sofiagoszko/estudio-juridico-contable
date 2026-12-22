import { type ReactNode, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useElementSize } from '@/hooks/useElementSize';

interface Viewport {
  width: number;
  height: number;
}

interface ViewportPreviewProps {
  viewport: Viewport;
  children: ReactNode;
}

export function ViewportPreview({ viewport, children }: ViewportPreviewProps) {
  const [frame, setFrame] = useState<HTMLIFrameElement | null>(null);
  const [wrapper, setWrapper] = useState<HTMLDivElement | null>(null);
  const [content, setContent] = useState<HTMLDivElement | null>(null);
  const body = useFrameBody(frame);
  const { width } = useElementSize(wrapper);
  const { height } = useElementSize(content);

  const scale = width / viewport.width;
  const visibleHeight = Math.min(height || viewport.height, viewport.height);

  return (
    <div
      ref={setWrapper}
      className="relative w-full overflow-hidden"
      style={{ height: visibleHeight * scale }}
    >
      <iframe
        ref={setFrame}
        title="Vista previa"
        aria-hidden="true"
        tabIndex={-1}
        inert
        className="pointer-events-none absolute top-0 left-0 origin-top-left border-0"
        style={{ width: viewport.width, height: viewport.height, transform: `scale(${scale})` }}
      />
      {body && createPortal(<div ref={setContent}>{children}</div>, body)}
    </div>
  );
}

function useFrameBody(frame: HTMLIFrameElement | null): HTMLElement | null {
  const [body, setBody] = useState<HTMLElement | null>(null);
  const prepared = useRef<Document | null>(null);

  useEffect(() => {
    if (!frame) return;

    const prepare = () => {
      const frameDocument = frame.contentDocument;
      if (!frameDocument || frameDocument === prepared.current) return;
      prepared.current = frameDocument;
      copyPageStyles(frameDocument);
      setBody(frameDocument.body);
    };

    prepare();
    frame.addEventListener('load', prepare);
    return () => frame.removeEventListener('load', prepare);
  }, [frame]);

  return body;
}

function copyPageStyles(frameDocument: Document) {
  frameDocument.documentElement.lang = document.documentElement.lang;
  for (const style of document.head.querySelectorAll('link[rel="stylesheet"], style')) {
    frameDocument.head.append(style.cloneNode(true));
  }
}
