import { MessageCircle, User } from 'lucide-react'
import { EQUIPO } from '../constants'
import { useScrollAnimation } from '../hooks/useScrollAnimation'
import type { MiembroEquipo } from '../types'

interface TarjetaMiembroProps {
  miembro: MiembroEquipo
  index: number
}

function TarjetaMiembro({ miembro, index }: TarjetaMiembroProps) {
  const { ref, isVisible } = useScrollAnimation()
  const waUrl = `https://wa.me/${miembro.whatsapp}?text=${miembro.whatsappMensaje}`

  return (
    <div
      ref={ref}
      className={`bg-white rounded-lg overflow-hidden border border-primary/8 hover:shadow-lg transition-all duration-300 ${
        isVisible ? 'animate-fade-up' : 'opacity-0'
      }`}
      style={{ animationDelay: `${index * 150}ms` }}
    >
      {/* Foto o placeholder */}
      <div className="aspect-square bg-cream flex items-center justify-center overflow-hidden">
        {miembro.foto !== null ? (
          <img
            src={miembro.foto}
            alt={miembro.nombre}
            className="w-full h-full object-cover object-top"
          />
        ) : (
          <div className="flex flex-col items-center gap-3 text-primary/20">
            <User size={64} strokeWidth={1} />
            <p className="text-xs">Foto próximamente</p>
          </div>
        )}
      </div>

      <div className="p-7">
        <p className="text-primary/40 text-xs tracking-wider uppercase mb-1">{miembro.rol}</p>
        <h3 className="font-serif text-xl text-primary font-semibold mb-1">{miembro.nombre}</h3>
        <p className="text-primary/60 text-sm mb-6">{miembro.especialidad}</p>

        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 bg-green-500 text-white px-5 py-2.5 text-sm font-medium rounded hover:bg-green-600 transition-colors duration-200"
        >
          <MessageCircle size={16} />
          Contactar por WhatsApp
        </a>
      </div>
    </div>
  )
}

export default function Equipo() {
  const { ref, isVisible } = useScrollAnimation()

  return (
    <section id="equipo" className="py-20 sm:py-28 bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">

        <div
          ref={ref}
          className={`text-center mb-14 ${isVisible ? 'animate-fade-up' : 'opacity-0'}`}
        >
          <p className="text-primary/40 text-xs tracking-[0.2em] uppercase mb-3">Quiénes somos</p>
          <h2 className="font-serif text-3xl sm:text-4xl text-primary font-semibold mb-4">
            Nuestro equipo
          </h2>
          <p className="text-primary/60 max-w-xl mx-auto text-sm leading-relaxed">
            Profesionales con trayectoria y compromiso, dispuestos a acompañarte en cada etapa.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-3xl mx-auto">
          {EQUIPO.map((miembro, i) => (
            <TarjetaMiembro key={miembro.id} miembro={miembro} index={i} />
          ))}
        </div>
      </div>
    </section>
  )
}
