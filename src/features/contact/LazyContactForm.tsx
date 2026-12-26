import {
  type ComponentType,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { Button } from '@/components/Button';
import { FieldError } from '@/components/FieldError';
import { Skeleton, SkeletonBlock } from '@/components/Skeleton';
import type { ContactFormHandle, ContactFormProps } from '@/features/contact/ContactForm';

type LoadContactForm = () => Promise<ComponentType<ContactFormProps>>;

interface LazyContactFormProps extends Pick<ContactFormProps, 'professionals' | 'ref'> {
  load?: LoadContactForm;
  onReload?: () => void;
}

const loadContactForm: LoadContactForm = async () =>
  (await import('@/features/contact/ContactForm')).ContactForm;

const reloadPage = () => window.location.reload();

export function LazyContactForm({
  professionals,
  ref,
  load = loadContactForm,
  onReload = reloadPage,
}: LazyContactFormProps) {
  const [Form, setForm] = useState<ComponentType<ContactFormProps> | null>(null);
  const [failed, setFailed] = useState(false);
  const form = useRef<ContactFormHandle>(null);
  const pending = useRef<Parameters<ContactFormHandle['applyService']>>(null);

  useEffect(() => {
    let cancelled = false;

    load().then(
      (loaded) => {
        if (!cancelled) setForm(() => loaded);
      },
      () => {
        if (!cancelled) setFailed(true);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [load]);

  useImperativeHandle(
    ref,
    () => ({
      applyService(...request) {
        if (form.current) form.current.applyService(...request);
        else pending.current = request;
      },
    }),
    [],
  );

  const attachForm = useCallback((handle: ContactFormHandle | null) => {
    form.current = handle;
    if (!handle || !pending.current) return;

    const request = pending.current;
    pending.current = null;
    handle.applyService(...request);
  }, []);

  if (failed) return <LoadFailed onReload={onReload} />;
  if (!Form) return <ContactFormSkeleton />;
  return <Form ref={attachForm} professionals={professionals} />;
}

function LoadFailed({ onReload }: { onReload: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-4">
      <FieldError>
        No pudimos cargar el formulario. Recargá la página o usá los otros medios de contacto.
      </FieldError>
      <Button variant="secondary" size="small" onClick={onReload}>
        Recargar
      </Button>
    </div>
  );
}

function ContactFormSkeleton() {
  return (
    <Skeleton className="flex flex-col gap-6">
      <SkeletonBlock className="h-19.5 w-full" />
      <SkeletonBlock className="h-19.5 w-full" />
      <SkeletonBlock className="h-19.5 w-full max-w-75" />
      <SkeletonBlock className="h-18 w-60 max-w-full" />
      <SkeletonBlock className="h-49 w-full" />
      <SkeletonBlock className="h-18 w-full" />
      <SkeletonBlock className="h-6 w-60 max-w-full" />
      <SkeletonBlock className="h-18.5 w-full" />
      <SkeletonBlock className="h-13 w-40" />
    </Skeleton>
  );
}
