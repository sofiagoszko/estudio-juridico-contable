import { zodResolver } from '@hookform/resolvers/zod';
import type { Seccion } from '@shared/content/sections';
import { type ReactNode, useEffect, useState } from 'react';
import { type FieldValues, FormProvider, useForm } from 'react-hook-form';
import { useBlocker } from 'react-router';
import type * as z from 'zod';
import { useAdminContext } from '@/features/admin/admin-context';
import { LeaveDialog } from '@/features/admin/sections/LeaveDialog';
import { SaveBar } from '@/features/admin/sections/SaveBar';
import { type SaveStatus, useSectionSave } from '@/features/admin/sections/useSectionSave';

interface SectionFormProps<Values extends FieldValues> {
  seccion: Seccion;
  title: string;
  schema: z.ZodType<Values, Values>;
  initial: Values;
  hash: string;
  onReload: () => void;
  children: ReactNode;
}

export function SectionForm<Values extends FieldValues>({
  seccion,
  title,
  schema,
  initial,
  hash,
  onReload,
  children,
}: SectionFormProps<Values>) {
  const { summary, markDirty } = useAdminContext();
  const form = useForm<Values, unknown, Values>({ resolver: zodResolver(schema), values: initial });
  const { isDirty } = form.formState;
  const { status, save } = useSectionSave({ seccion, hash, form, onSaved: summary.refresh });
  const [focusRequest, setFocusRequest] = useState(0);
  const focusMessage = () => setFocusRequest((count) => count + 1);
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isDirty && currentLocation.pathname !== nextLocation.pathname,
  );

  useEffect(() => {
    markDirty(seccion, isDirty);
    return () => markDirty(seccion, false);
  }, [markDirty, seccion, isDirty]);

  const saveFromBar = async () => {
    if (focusesMessage(await save())) focusMessage();
  };

  const saveAndLeave = async () => {
    const result = await save();
    if (blocker.state !== 'blocked') return;
    if (result.kind === 'saved') {
      blocker.proceed();
    } else {
      blocker.reset();
      focusMessage();
    }
  };

  return (
    <FormProvider {...form}>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void saveFromBar();
        }}
        className="flex flex-col gap-8"
      >
        {children}
        <SaveBar
          status={status}
          dirty={isDirty}
          focusRequest={focusRequest}
          onSave={() => void saveFromBar()}
          onReload={onReload}
        />
      </form>
      {blocker.state === 'blocked' && (
        <LeaveDialog
          title={title}
          saving={status.kind === 'saving'}
          onSave={() => void saveAndLeave()}
          onDiscard={blocker.proceed}
          onStay={blocker.reset}
        />
      )}
    </FormProvider>
  );
}

const focusesMessage = (result: SaveStatus) =>
  result.kind === 'saved' || (result.kind === 'error' && result.error.kind !== 'validation');
