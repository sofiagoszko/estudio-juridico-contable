export const USOS_IMAGEN = ['portada', 'portada-movil', 'profesional', 'seo'] as const;

export type UsoImagen = (typeof USOS_IMAGEN)[number];

export interface Medidas {
  ancho: number;
  alto: number;
}

export const MEDIDAS_IMAGEN: Record<UsoImagen, Medidas> = {
  portada: { ancho: 1920, alto: 800 },
  'portada-movil': { ancho: 960, alto: 400 },
  profesional: { ancho: 800, alto: 1000 },
  seo: { ancho: 1200, alto: 630 },
};

export const PORTADA_MOVIL_MEDIA = '(max-width: 45rem)';

export const MAX_IMAGEN_BYTES = 2 * 1024 * 1024;
