import type { Seccion } from '@shared/content/sections';
import { type ReactNode, useRef } from 'react';
import type { FieldValues } from 'react-hook-form';
import type * as z from 'zod';
import { Skeleton, SkeletonBlock } from '@/components/Skeleton';
import { ApiErrorNotice } from '@/features/admin/ApiErrorNotice';
import { PageTitle } from '@/features/admin/layout/PageTitle';
import { SectionForm } from '@/features/admin/sections/SectionForm';
import { useResource } from '@/features/admin/useResource';
import { fetchSection } from '@/lib/admin-api';

interface SectionEditorProps<Values extends FieldValues> {
  seccion: Seccion;
  schema: z.ZodType<Values, Values>;
  title: string;
  prepare?: (data: Values) => Values;
  scope?: string;
  children: ReactNode;
}

export function SectionEditor<Values extends FieldValues>({
  seccion,
  schema,
  title,
  prepare = (data) => data,
  scope,
  children,
}: SectionEditorProps<Values>) {
  const section = useResource(async (signal) => {
    const { data, hash } = await fetchSection(seccion, schema, signal);
    return { data: prepare(data), hash };
  });
  const titleRef = useRef<HTMLHeadingElement>(null);

  const reload = () => {
    titleRef.current?.focus();
    section.reload();
  };

  return (
    <>
      <PageTitle ref={titleRef}>{title}</PageTitle>
      {section.status === 'loading' && <SectionSkeleton />}
      {section.status === 'error' && (
        <ApiErrorNotice error={section.error} onRetry={section.reload} />
      )}
      {section.status === 'ready' && (
        <SectionForm
          seccion={seccion}
          title={title}
          schema={schema}
          initial={section.data.data}
          hash={section.data.hash}
          scope={scope}
          onReload={reload}
          onCancel={() => titleRef.current?.focus()}
        >
          {children}
        </SectionForm>
      )}
    </>
  );
}

function SectionSkeleton() {
  return (
    <Skeleton className="flex flex-col gap-6">
      {[0, 1, 2].map((field) => (
        <div key={field} className="flex flex-col gap-2">
          <SkeletonBlock className="h-5 w-40" />
          <SkeletonBlock className="h-12 w-full" />
        </div>
      ))}
    </Skeleton>
  );
}
