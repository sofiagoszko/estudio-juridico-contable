import { MEDIDAS_IMAGEN, type UsoImagen } from '@shared/media';
import { type ChangeEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { ErrorIcon } from '@/components/icons';
import { LINK_STYLES } from '@/components/link-styles';
import {
  ACCEPTED_IMAGE_TYPES,
  ADMIN_PATH,
  CROP_PREVIEW_WIDTH,
  IMAGE_FORMAT_BY_USE,
  MAX_SOURCE_IMAGE_BYTES,
  MAX_SOURCE_IMAGE_MB,
  MIN_SOURCE_SCALE,
} from '@/config';
import { CropCanvas, DragSurface } from '@/features/admin/media/CropEditor';
import { type SaveStatus, useSaveStatus } from '@/features/admin/sections/useSectionSave';
import { uploadImage } from '@/lib/admin-api';
import { type ApiError, toApiError } from '@/lib/api';
import { decodeImage, ImageError, renderImage } from '@/lib/image-processing';
import {
  CENTER,
  canMove,
  cropRect,
  isLargeEnough,
  minimumSize,
  type Position,
  type Size,
} from '@/utils/image-crop';
import { mediaUrl } from '@/utils/media';

export interface ImageView {
  label?: string;
  className?: string;
  render: (background: ReactNode) => ReactNode;
}

interface ImageFieldProps {
  label: string;
  help?: string;
  value: string;
  usos: readonly [UsoImagen, ...UsoImagen[]];
  onUploaded: (claves: string[]) => void;
  error?: string;
  views?: readonly ImageView[];
}

interface Cropping {
  image: ImageBitmap;
  position: Position;
}

type Notice =
  | { kind: 'problem'; message: string }
  | { kind: 'upload-error'; error: ApiError }
  | { kind: 'uploaded'; clave: string; status: SaveStatus };

type Problem = ImageError['problem'] | 'too-small' | 'heavy';

const sizeOf = (uso: UsoImagen): Size => ({
  width: MEDIDAS_IMAGEN[uso].ancho,
  height: MEDIDAS_IMAGEN[uso].alto,
});

export function ImageField({
  label,
  help,
  value,
  usos,
  onUploaded,
  error,
  views,
}: ImageFieldProps) {
  const id = useId();
  const status = useSaveStatus();
  const inputRef = useRef<HTMLInputElement>(null);
  const changeRef = useRef<HTMLButtonElement>(null);
  const cropTitleRef = useRef<HTMLHeadingElement>(null);
  const upload = useRef<AbortController | null>(null);
  const pendingFocus = useRef<'change' | 'crop' | null>(null);
  const [cropping, setCropping] = useState<Cropping | null>(null);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const croppingImage = cropping?.image;

  const target = sizeOf(usos[0]);
  const minScale = MIN_SOURCE_SCALE[usos[0]];
  const aspect = target.width / target.height;
  const canvasSize = { width: CROP_PREVIEW_WIDTH, height: Math.round(CROP_PREVIEW_WIDTH / aspect) };
  const frame = aspect < 1 ? 'max-w-80' : 'max-w-3xl';

  useEffect(() => {
    const next = pendingFocus.current;
    pendingFocus.current = null;
    if (next === 'change') changeRef.current?.focus();
    if (next === 'crop') cropTitleRef.current?.focus();
  });

  // La foto decodificada ocupa mucha memoria y el navegador no la libera solo.
  useEffect(() => {
    if (!croppingImage) return;
    return function releaseImage() {
      croppingImage.close();
    };
  }, [croppingImage]);

  // Si se sale de la pantalla mientras sube, la subida se cancela.
  useEffect(() => {
    return function cancelUpload() {
      upload.current?.abort();
    };
  }, []);

  const showProblem = (problem: Problem) =>
    setNotice({ kind: 'problem', message: problemMessage(problem, minimumSize(target, minScale)) });

  const closeCrop = () => {
    upload.current?.abort();
    upload.current = null;
    setUploading(false);
    setCropping(null);
    pendingFocus.current = 'change';
  };

  const choose = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) return showProblem('not-image');
    if (file.size > MAX_SOURCE_IMAGE_BYTES) return showProblem('heavy');

    try {
      const image = await decodeImage(file);
      if (!isLargeEnough(image, target, minScale)) {
        image.close();
        showProblem('too-small');
        return;
      }
      setNotice(null);
      setCropping({ image, position: CENTER });
      pendingFocus.current = 'crop';
    } catch (caught) {
      showProblem(caught instanceof ImageError ? caught.problem : 'not-image');
    }
  };

  const confirm = async ({ image, position }: Cropping) => {
    const controller = new AbortController();
    upload.current = controller;
    setUploading(true);
    setNotice(null);
    const crop = cropRect(image, aspect, position);

    try {
      const claves: string[] = [];
      for (const uso of usos) {
        const blob = await renderImage(image, crop, sizeOf(uso), IMAGE_FORMAT_BY_USE[uso]);
        claves.push(await uploadImage(uso, blob, controller.signal));
      }
      if (controller.signal.aborted) return;
      onUploaded(claves);
      setNotice({ kind: 'uploaded', clave: claves[0] ?? '', status });
      closeCrop();
    } catch (caught) {
      if (controller.signal.aborted) return;
      setUploading(false);
      if (caught instanceof ImageError) showProblem(caught.problem);
      else setNotice({ kind: 'upload-error', error: toApiError(caught) });
    }
  };

  const helpId = help ? `${id}-ayuda` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const hintId = `${id}-arrastrar`;
  const describedBy = [helpId, errorId].filter(Boolean).join(' ') || undefined;
  const uploaded =
    notice?.kind === 'uploaded' && notice.clave === value && notice.status === status;

  const crop = cropping ? cropRect(cropping.image, aspect, cropping.position) : null;
  const movable = cropping !== null && crop !== null && canMove(cropping.image, crop);
  const background = cropping && crop && (
    <CropCanvas
      image={cropping.image}
      crop={crop}
      size={canvasSize}
      className="absolute inset-0 size-full object-cover"
    />
  );

  const defaultView: ImageView = {
    render: (photo) => (
      <div className="relative w-full bg-line-soft" style={{ aspectRatio: `${aspect}` }}>
        {photo ??
          (value && (
            <img
              src={mediaUrl(value)}
              alt="Foto actual"
              className="absolute inset-0 size-full object-cover"
            />
          ))}
      </div>
    ),
  };

  return (
    <div role="group" aria-labelledby={`${id}-titulo`} className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <p id={`${id}-titulo`} className="text-base font-semibold text-ink-900">
          {label}
        </p>
        {help && (
          <p id={helpId} className="text-base text-ink-600">
            {help}
          </p>
        )}
      </div>

      {cropping && (
        <h3
          ref={cropTitleRef}
          tabIndex={-1}
          className="font-serif text-h3 text-night-900 outline-none"
        >
          Elegí cómo se ve la foto
        </h3>
      )}

      <div className={`flex w-full flex-wrap items-start gap-4 ${frame}`}>
        {(views ?? [defaultView]).map((view, index) => (
          <figure
            key={view.label ?? index}
            className={`flex flex-col gap-2 ${view.className ?? 'w-full'}`}
          >
            <div className="relative">
              <div className="overflow-hidden rounded border border-line">
                {view.render(background)}
              </div>
              {cropping && crop && movable && (
                <DragSurface
                  source={cropping.image}
                  crop={crop}
                  position={cropping.position}
                  onMove={(position) => setCropping({ ...cropping, position })}
                  focusable={index === 0}
                  describedBy={hintId}
                />
              )}
            </div>
            {view.label && (
              <figcaption className="text-ui-sm text-ink-600">{view.label}</figcaption>
            )}
          </figure>
        ))}
      </div>

      {cropping ? (
        <div className={`flex w-full flex-col gap-4 ${frame}`}>
          {movable && (
            <p id={hintId} className="text-ui-sm text-ink-600">
              Arrastrá la foto para elegir qué parte se ve. Con el teclado, usá las flechas.
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            <Button
              onClick={() => void confirm(cropping)}
              sending={uploading}
              sendingLabel="Subiendo…"
            >
              Usar esta foto
            </Button>
            <Button variant="secondary" onClick={closeCrop}>
              Cancelar
            </Button>
          </div>
        </div>
      ) : (
        <div>
          <Button
            ref={changeRef}
            variant="secondary"
            size="small"
            aria-describedby={describedBy}
            onClick={() => inputRef.current?.click()}
          >
            Cambiar foto
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED_IMAGE_TYPES.join(',')}
            hidden
            onChange={(event) => void choose(event)}
          />
        </div>
      )}

      {uploaded && (
        <p role="status" className="text-ui-sm text-ink-600">
          Foto lista. Se publica cuando toques Guardar.
        </p>
      )}
      <div aria-live="polite">
        {notice?.kind === 'problem' && <FieldProblem>{notice.message}</FieldProblem>}
        {notice?.kind === 'upload-error' && <UploadError error={notice.error} />}
      </div>
      {error && (
        <p id={errorId} className="flex items-start gap-2 font-medium text-error-700">
          <ErrorIcon />
          {error}
        </p>
      )}
    </div>
  );
}

function problemMessage(problem: Problem, minimum: Size): string {
  switch (problem) {
    case 'not-image':
      return 'Ese archivo no es una foto. Elegí un archivo JPG o PNG.';
    case 'too-small':
      return `La foto es demasiado chica. Elegí una de al menos ${minimum.width} × ${minimum.height} píxeles.`;
    case 'heavy':
      return `La foto pesa más de ${MAX_SOURCE_IMAGE_MB} MB. Elegí una más liviana.`;
    case 'unsupported':
      return 'Este navegador no puede preparar la foto. Probá con otro, como Chrome o Firefox.';
    case 'too-large':
      return 'No pudimos achicar la foto lo suficiente. Probá con otra.';
  }
}

function FieldProblem({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 font-medium text-error-700">
      <ErrorIcon />
      {children}
    </p>
  );
}

function UploadError({ error }: { error: ApiError }) {
  return (
    <div className="flex flex-col items-start gap-1">
      <FieldProblem>No pudimos subir la foto. {error.message}</FieldProblem>
      {error.kind === 'session' && (
        <a href={ADMIN_PATH} target="_blank" className={LINK_STYLES.action}>
          Volver a entrar <span className="sr-only">(se abre en otra pestaña)</span>
        </a>
      )}
    </div>
  );
}
