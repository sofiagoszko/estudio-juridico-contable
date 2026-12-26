import type { Seccion } from '@shared/content/sections';
import { INVALID_DATA_MESSAGE } from '@shared/validation';
import { createContext, useContext, useRef, useState } from 'react';
import type { FieldPath, FieldValues, UseFormReturn } from 'react-hook-form';
import { saveSection } from '@/lib/admin-api';
import { ApiError, type FieldError, toApiError } from '@/lib/api';
import { hasPath } from '@/utils/has-path';

export type SaveStatus =
  | { kind: 'idle' }
  | { kind: 'saving' }
  | { kind: 'saved'; edited: boolean }
  | { kind: 'error'; error: ApiError; details: string[] };

export const SaveStatusContext = createContext<SaveStatus>({ kind: 'idle' });

export const useSaveStatus = () => useContext(SaveStatusContext);

interface SectionSaveOptions<Values extends FieldValues> {
  seccion: Seccion;
  hash: string;
  form: UseFormReturn<Values>;
  onSaved: () => void;
}

export function useSectionSave<Values extends FieldValues>({
  seccion,
  hash,
  form,
  onSaved,
}: SectionSaveOptions<Values>) {
  const currentHash = useRef(hash);
  const sentValues = useRef('');
  const [status, setStatus] = useState<SaveStatus>({ kind: 'idle' });

  const finish = (next: SaveStatus) => {
    setStatus(next);
    return next;
  };

  const persist = async (data: Values) => {
    setStatus({ kind: 'saving' });
    try {
      currentHash.current = await saveSection(seccion, currentHash.current, data);
      const edited = snapshot(form) !== sentValues.current;
      form.reset(data, { keepValues: edited });
      onSaved();
      return finish({ kind: 'saved', edited });
    } catch (caught) {
      const error = toApiError(caught);
      const details = error.kind === 'validation' ? markFields(form, error.fields) : [];
      return finish({ kind: 'error', error, details });
    }
  };

  const save = () =>
    new Promise<SaveStatus>((resolve) => {
      sentValues.current = snapshot(form);
      void form.handleSubmit(
        async (data) => resolve(await persist(data)),
        () =>
          resolve(
            finish({
              kind: 'error',
              error: new ApiError('validation', INVALID_DATA_MESSAGE),
              details: [],
            }),
          ),
      )();
    });

  const cancel = () => {
    form.reset();
    sentValues.current = snapshot(form);
    setStatus({ kind: 'idle' });
  };

  return { status, save, cancel };
}

const snapshot = <Values extends FieldValues>(form: UseFormReturn<Values>) =>
  JSON.stringify(form.getValues());

function markFields<Values extends FieldValues>(
  form: UseFormReturn<Values>,
  fields: FieldError[],
): string[] {
  const values = form.getValues();
  const isField = (path: string): path is FieldPath<Values> => hasPath(values, path);
  const unmatched: string[] = [];
  let first: FieldPath<Values> | undefined;

  for (const { path, message } of fields) {
    const name = path.replace(/^data\./, '');
    if (name !== path && isField(name)) {
      form.setError(name, { type: 'server', message });
      first ??= name;
    } else {
      unmatched.push(message);
    }
  }
  if (first) form.setFocus(first);
  return unmatched;
}
