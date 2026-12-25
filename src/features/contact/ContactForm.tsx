import { zodResolver } from '@hookform/resolvers/zod';
import { type FormEvent, type Ref, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { type Contact, CONTACT_LIMITS, type ContactInput, contactSchema } from '@shared/contact';
import type { Area, Profesionales, Servicio } from '@shared/content/schema';
import { whatsappDeProfesional } from '@shared/whatsapp';
import { Button } from '@/components/Button';
import { CheckboxField } from '@/components/CheckboxField';
import { FieldError } from '@/components/FieldError';
import { WhatsappIcon } from '@/components/icons';
import { Link } from '@/components/Link';
import { RadioGroupField } from '@/components/RadioGroupField';
import { TextAreaField } from '@/components/TextAreaField';
import { TextField } from '@/components/TextField';
import { AREA_OPTIONS, CONTACT_AREAS } from '@/config';
import { draftForService } from '@/features/contact/contact-draft';
import { ContactSuccess } from '@/features/contact/ContactSuccess';
import { TurnstileField } from '@/features/contact/TurnstileField';
import { LEGAL_NOTICE_PATH, PRIVACY_PATH } from '@/features/layout/navigation';
import { toApiError } from '@/lib/api';
import { type SendContact, sendContact } from '@/lib/contact-api';
import { type LoadTurnstile, loadTurnstile as loadTurnstileApi } from '@/lib/turnstile';

export interface ContactFormHandle {
  applyService: (area: Area, service: Pick<Servicio, 'titulo'>) => void;
}

const EMPTY: ContactInput = {
  nombre: '',
  email: '',
  telefono: '',
  area: '',
  mensaje: '',
  consentimiento: false,
  avisoLegal: false,
  turnstileToken: '',
};

const FIELDS = Object.keys(EMPTY);

const isField = (path: string): path is keyof ContactInput => FIELDS.includes(path);

const RADIO_OPTIONS = AREA_OPTIONS.map(({ area, label }) => ({ value: area, label }));

interface Problem {
  message: string;
  area: Area;
}

export interface ContactFormProps {
  professionals: Profesionales;
  ref?: Ref<ContactFormHandle>;
  send?: SendContact;
  loadTurnstile?: LoadTurnstile;
}

export function ContactForm({
  professionals,
  ref,
  send = sendContact,
  loadTurnstile = loadTurnstileApi,
}: ContactFormProps) {
  const form = useForm<ContactInput, unknown, Contact>({
    resolver: zodResolver(contactSchema),
    defaultValues: EMPTY,
  });
  const { register, handleSubmit, setError, setValue, getValues, reset, setFocus } = form;
  const { errors, isSubmitting, isSubmitted } = form.formState;
  const [sent, setSent] = useState<{ name: string; email: string } | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [turnstileReset, setTurnstileReset] = useState(0);
  const prefill = useRef('');
  const sending = useRef(false);
  const focusNameOnReturn = useRef(false);

  useImperativeHandle(ref, () => ({
    applyService(area, service) {
      if (sent) {
        reset(EMPTY);
        prefill.current = '';
        setSent(null);
      }
      const draft = draftForService(
        { area: null, message: getValues('mensaje'), prefill: prefill.current },
        area,
        service,
      );
      prefill.current = draft.prefill;
      const options = { shouldValidate: isSubmitted, shouldDirty: true };
      setValue('area', area, options);
      setValue('mensaje', draft.message, options);
    },
  }));

  useEffect(() => {
    if (!sent && focusNameOnReturn.current) {
      focusNameOnReturn.current = false;
      setFocus('nombre');
    }
  }, [sent, setFocus]);

  const onValid = async (contact: Contact) => {
    setProblem(null);
    try {
      await send(contact);
      setSent({ name: contact.nombre, email: contact.email });
    } catch (error) {
      const apiError = toApiError(error);
      const fields = apiError.fields.flatMap(({ path, message }) =>
        isField(path) ? [{ path, message }] : [],
      );

      if (apiError.kind === 'validation' && fields.length > 0) {
        fields.forEach(({ path, message }, index) => {
          setError(path, { type: 'server', message }, { shouldFocus: index === 0 });
        });
      } else {
        setProblem({ message: apiError.message, area: contact.area });
      }
    } finally {
      // El token de Turnstile sirve para un solo envío.
      setValue('turnstileToken', '');
      setTurnstileReset((count) => count + 1);
    }
  };

  // El guardia se activa antes de validar: la validación es asíncrona y un segundo envío
  // podría colarse mientras el botón todavía no se deshabilitó.
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending.current) return;
    sending.current = true;
    void handleSubmit(onValid)(event).finally(() => {
      sending.current = false;
    });
  };

  const sendAnother = () => {
    reset(EMPTY);
    prefill.current = '';
    setProblem(null);
    focusNameOnReturn.current = true;
    setSent(null);
  };

  if (sent) {
    return (
      <ContactSuccess
        name={sent.name}
        email={sent.email}
        professionals={professionals}
        onSendAnother={sendAnother}
      />
    );
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-6">
      <TextField
        label="Nombre y apellido"
        required
        autoComplete="name"
        placeholder="Por ejemplo, Juan Pérez"
        maxLength={CONTACT_LIMITS.nombre}
        error={errors.nombre?.message}
        {...register('nombre')}
      />
      <TextField
        label="Email"
        type="email"
        required
        autoComplete="email"
        placeholder="nombre@correo.com"
        error={errors.email?.message}
        {...register('email')}
      />
      <div className="max-w-75">
        <TextField
          label="Teléfono (opcional)"
          type="tel"
          autoComplete="tel"
          placeholder="221 555 0101"
          error={errors.telefono?.message}
          {...register('telefono')}
        />
      </div>
      <RadioGroupField
        legend="Área de consulta"
        required
        options={RADIO_OPTIONS}
        error={errors.area?.message}
        {...register('area')}
      />
      <TextAreaField
        label="Mensaje"
        required
        rows={6}
        error={errors.mensaje?.message}
        {...register('mensaje')}
      />
      <CheckboxField
        required
        label={
          <>
            Acepto que el estudio use mis datos personales solo para responder esta consulta, según
            la Ley 25.326 y la{' '}
            <Link href={PRIVACY_PATH} target="_blank" rel="noopener">
              política de privacidad<span className="sr-only"> (se abre en una pestaña nueva)</span>
            </Link>
            .
          </>
        }
        error={errors.consentimiento?.message}
        {...register('consentimiento')}
      />
      <CheckboxField
        required
        label={
          <>
            He leído y acepto el{' '}
            <Link href={LEGAL_NOTICE_PATH} target="_blank" rel="noopener">
              aviso legal<span className="sr-only"> (se abre en una pestaña nueva)</span>
            </Link>
            .
          </>
        }
        error={errors.avisoLegal?.message}
        {...register('avisoLegal')}
      />
      <TurnstileField
        loadTurnstile={loadTurnstile}
        resetKey={turnstileReset}
        error={errors.turnstileToken?.message}
        onToken={(token) => {
          setValue('turnstileToken', token, { shouldValidate: isSubmitted && token !== '' });
        }}
      />
      {problem && <SendProblem problem={problem} professionals={professionals} />}
      <div>
        <Button type="submit" sending={isSubmitting}>
          Enviar consulta
        </Button>
      </div>
    </form>
  );
}

function SendProblem({
  problem: { message, area },
  professionals,
}: {
  problem: Problem;
  professionals: Profesionales;
}) {
  const areaTitle = CONTACT_AREAS.find((each) => each.area === area)?.title ?? '';

  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-1 rounded border-2 border-error-700 p-4"
    >
      <FieldError>{message}</FieldError>
      <Link variant="action" href={whatsappDeProfesional(professionals[area])}>
        <WhatsappIcon />
        Escribir por WhatsApp al {areaTitle.toLowerCase()}
      </Link>
    </div>
  );
}
