
export interface MiembroEquipo {
  id: string
  nombre: string
  rol: string
  especialidad: string
  foto: string | null
  whatsapp: string
  whatsappMensaje: string
}

export interface Servicio {
  id: string
  titulo: string
  descripcion: string
  icono: string
}

export interface NavLink {
  label: string
  href: string
}

export interface EstudioInfo {
  nombre: string
  nombreCorto: string
  slogan: string
  email: string
  direccion: string
  horario: string
}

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
