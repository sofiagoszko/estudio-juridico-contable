import { zodResolver } from '@hookform/resolvers/zod';
import type { Seccion } from '@shared/content/sections';
import { type ReactNode, useEffect, useState } from 'react';
import { type FieldValues, FormProvider, useForm } from 'react-hook-form';
import { useBlocker, useLocation, useNavigate } from 'react-router';
import type * as z from 'zod';
import { useAdminContext } from '@/features/admin/admin-context';
import { LeaveDialog } from '@/features/admin/sections/LeaveDialog';
import { SaveBar } from '@/features/admin/sections/SaveBar';
import {
  type SaveStatus,
  SaveStatusContext,
  useSectionSave,
} from '@/features/admin/sections/useSectionSave';

interface SectionFormProps<Values extends FieldValues> {
  seccion: Seccion;
  title: string;
  schema: z.ZodType<Values, Values>;
  initial: Values;
  hash: string;
  scope?: string;
  onReload: () => void;
  onCancel: () => void;
  children: ReactNode;
}

export function SectionForm<Values extends FieldValues>({
  seccion,
  title,
  schema,
  initial,
  hash,
  scope,
  onReload,
  onCancel,
  children,
}: SectionFormProps<Values>) {
  const { summary, markDirty } = useAdminContext();
  const form = useForm<Values, unknown, Values>({ resolver: zodResolver(schema), values: initial });
  const { isDirty } = form.formState;
  const { status, save, cancel } = useSectionSave({
    seccion,
    hash,
    form,
    onSaved: summary.refresh,
  });
  const neverSaved =
    summary.status === 'ready' &&
    summary.data.some((entry) => entry.seccion === seccion && entry.updatedAt === null);
  const canSave = isDirty || (neverSaved && status.kind !== 'saved');
  const [focusRequest, setFocusRequest] = useState(0);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const focusMessage = () => setFocusRequest((count) => count + 1);
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isDirty && !staysInside(nextLocation.pathname, currentLocation.pathname, scope),
  );

  useEffect(() => {
    markDirty(seccion, isDirty);
    return () => markDirty(seccion, false);
  }, [markDirty, seccion, isDirty]);

  const saveFromBar = async () => {
    if (focusesMessage(await save())) focusMessage();
  };

  const cancelAndExit = () => {
    cancel();
    if (scope !== undefined && pathname !== scope) void navigate(scope);
    else onCancel();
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
        <SaveStatusContext value={status}>{children}</SaveStatusContext>
        <SaveBar
          status={status}
          dirty={isDirty}
          canSave={canSave}
          focusRequest={focusRequest}
          onSave={() => void saveFromBar()}
          onCancel={cancelAndExit}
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

function staysInside(next: string, current: string, scope: string | undefined) {
  if (scope === undefined) return next === current;
  return next === scope || next.startsWith(`${scope}/`);
}

const focusesMessage = (result: SaveStatus) =>
  (result.kind === 'saved' && !result.edited) ||
  (result.kind === 'error' && result.error.kind !== 'validation');
