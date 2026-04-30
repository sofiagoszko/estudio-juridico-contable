import { useState, useRef, ChangeEvent, FormEvent } from 'react'
import emailjs from '@emailjs/browser'
import { Send, CheckCircle, AlertCircle, Loader } from 'lucide-react'
import type { EstadoFormulario, FormData, FormErrors } from '../types'

const EMAILJS_SERVICE_ID  = import.meta.env.VITE_EMAILJS_SERVICE_ID
const EMAILJS_TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID
const EMAILJS_PUBLIC_KEY  = import.meta.env.VITE_EMAILJS_PUBLIC_KEY

const ESTADO_INICIAL: FormData = {
  nombre: '',
  email: '',
  telefono: '',
  asunto: '',
  mensaje: '',
  honeypot: '',
}

// --- Subcomponente Campo ---
interface CampoProps {
  label: string
  name: keyof FormData
  type: string
  placeholder: string
  value: string
  onChange: (e: ChangeEvent<HTMLInputElement>) => void
  error?: string
  autoComplete?: string
}

function Campo({ label, name, type, placeholder, value, onChange, error, autoComplete }: CampoProps) {
  return (
    <div>
      <label className="block text-sm font-medium text-primary/70 mb-1.5">
        {label}
      </label>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className={`w-full border rounded px-4 py-2.5 text-sm text-primary bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition ${
          error ? 'border-red-400' : 'border-primary/20'
        }`}
      />
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </div>
  )
}

// --- Componente principal ---
export default function ContactForm() {
  const [form, setForm]       = useState<FormData>(ESTADO_INICIAL)
  const [errores, setErrores] = useState<FormErrors>({})
  const [estado, setEstado]   = useState<EstadoFormulario>('idle')
  const formRef               = useRef<HTMLFormElement>(null)

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>): void => {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
    if (name in errores) {
      setErrores(prev => ({ ...prev, [name]: undefined }))
    }
  }

  const validar = (): boolean => {
    const nuevosErrores: FormErrors = {}
    if (!form.nombre.trim())  nuevosErrores.nombre  = 'El nombre es requerido'
    if (!form.email.trim())   nuevosErrores.email   = 'El email es requerido'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      nuevosErrores.email = 'Email inválido'
    }
    if (!form.mensaje.trim())          nuevosErrores.mensaje = 'El mensaje es requerido'
    else if (form.mensaje.trim().length < 10) nuevosErrores.mensaje = 'El mensaje es muy corto'

    setErrores(nuevosErrores)
    return Object.keys(nuevosErrores).length === 0
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault()

    // Protección honeypot
    if (form.honeypot) {
      console.warn('Bot detectado — envío bloqueado')
      return
    }

    if (!validar() || !formRef.current) return

    setEstado('enviando')

    try {
      await emailjs.sendForm(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        formRef.current,
        { publicKey: EMAILJS_PUBLIC_KEY }
      )
      setEstado('exito')
      setForm(ESTADO_INICIAL)
    } catch (error) {
      console.error('Error EmailJS:', error)
      setEstado('error')
    }
  }

  const resetForm = (): void => {
    setEstado('idle')
    setErrores({})
  }

  if (estado === 'exito') {
    return (
      <div className="text-center py-16 px-8">
        <CheckCircle size={52} className="text-green-500 mx-auto mb-4" />
        <h3 className="font-serif text-2xl text-primary mb-2">¡Mensaje enviado!</h3>
        <p className="text-primary/60 mb-6">Nos contactaremos con vos a la brevedad.</p>
        <button onClick={resetForm} className="text-sm text-primary/50 underline hover:text-primary transition-colors">
          Enviar otro mensaje
        </button>
      </div>
    )
  }

  if (estado === 'error') {
    return (
      <div className="text-center py-16 px-8">
        <AlertCircle size={52} className="text-red-500 mx-auto mb-4" />
        <h3 className="font-serif text-2xl text-primary mb-2">Algo salió mal</h3>
        <p className="text-primary/60 mb-6">
          Hubo un error al enviar. Podés escribirnos directamente por WhatsApp.
        </p>
        <button onClick={resetForm} className="text-sm text-primary underline hover:text-primary/60 transition-colors">
          Intentar de nuevo
        </button>
      </div>
    )
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-5">

      {/* Honeypot — invisible para usuarios, visible para bots */}
      <input
        type="text"
        name="honeypot"
        value={form.honeypot}
        onChange={handleChange}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', overflow: 'hidden' }}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <Campo
          label="Nombre completo *"
          name="nombre"
          type="text"
          placeholder="Juan García"
          value={form.nombre}
          onChange={handleChange}
          error={errores.nombre}
          autoComplete="name"
        />
        <Campo
          label="Email *"
          name="email"
          type="email"
          placeholder="juan@ejemplo.com"
          value={form.email}
          onChange={handleChange}
          error={errores.email}
          autoComplete="email"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <Campo
          label="Teléfono (opcional)"
          name="telefono"
          type="tel"
          placeholder="+54 11 1234-5678"
          value={form.telefono}
          onChange={handleChange}
          autoComplete="tel"
        />
        <div>
          <label className="block text-sm font-medium text-primary/70 mb-1.5">Asunto</label>
          <select
            name="asunto"
            value={form.asunto}
            onChange={handleChange}
            className="w-full border border-primary/20 rounded px-4 py-2.5 text-sm text-primary bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
          >
            <option value="">Seleccioná un área</option>
            <option value="Derecho Civil">Derecho Civil</option>
            <option value="Derecho Comercial">Derecho Comercial</option>
            <option value="Derecho Laboral">Derecho Laboral</option>
            <option value="Asesoría Contable">Asesoría Contable</option>
            <option value="Asesoría Impositiva">Asesoría Impositiva</option>
            <option value="Otro">Otro</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-primary/70 mb-1.5">Mensaje *</label>
        <textarea
          name="mensaje"
          value={form.mensaje}
          onChange={handleChange}
          rows={5}
          placeholder="Contanos brevemente tu consulta..."
          className={`w-full border rounded px-4 py-2.5 text-sm text-primary bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition resize-none ${
            errores.mensaje ? 'border-red-400' : 'border-primary/20'
          }`}
        />
        {errores.mensaje && <p className="text-red-500 text-xs mt-1">{errores.mensaje}</p>}
      </div>

      <button
        type="submit"
        disabled={estado === 'enviando'}
        className="w-full sm:w-auto flex items-center justify-center gap-2 bg-primary text-white px-8 py-3 text-sm font-medium rounded hover:bg-primary-light disabled:opacity-60 disabled:cursor-not-allowed transition-all duration-200"
      >
        {estado === 'enviando' ? (
          <><Loader size={16} className="animate-spin" /> Enviando...</>
        ) : (
          <><Send size={16} /> Enviar consulta</>
        )}
      </button>

      <p className="text-xs text-primary/40">
        * Campos requeridos. Tu información es confidencial y no será compartida con terceros.
      </p>
    </form>
  )
}
