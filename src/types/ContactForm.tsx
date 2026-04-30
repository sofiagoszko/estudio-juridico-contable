// Estados posibles del formulario de contacto
export type EstadoFormulario = 'idle' | 'enviando' | 'exito' | 'error'

export interface FormData {
  nombre: string
  email: string
  telefono: string
  asunto: string
  mensaje: string
  honeypot: string
}

export type FormErrors = Partial<Record<keyof Omit<FormData, 'honeypot' | 'telefono' | 'asunto'>, string>>