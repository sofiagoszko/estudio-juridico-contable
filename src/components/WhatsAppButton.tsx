import { MessageCircle } from 'lucide-react'
import { EQUIPO } from '../constants'

export default function WhatsAppButton() {
  // Usamos la abogada como contacto principal del botón flotante
  // Cambiá el índice [0] o [1] según preferencia
  const contacto = EQUIPO[0]
  const url = `https://wa.me/${contacto.whatsapp}?text=${contacto.whatsappMensaje}`

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Contactar por WhatsApp"
      className="fixed bottom-5 right-5 z-40 bg-green-500 text-white p-4 rounded-full shadow-xl hover:bg-green-600 transition-all duration-200 hover:scale-110 flex items-center justify-center"
    >
      <MessageCircle size={24} />
    </a>
  )
}
